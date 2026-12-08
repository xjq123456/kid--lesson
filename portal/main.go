// 学习门户。一个 Go 可执行文件，列出"游戏 / 视频"资源卡片，平板点开就能玩或看。
//
// 设计取舍：
// - 零第三方依赖，只用标准库。这样 `go build` 在 Windows/Mac/Linux 离线也能出 exe。
//   数据存成一个 JSON 文件（portal.db.json），相当于一个嵌入式文件库；资源很少，足够用。
// - 资源由管理员在 /admin 页面手动添加（填网址 + 备注 + 类型）。类型 game 直接跳转，
//   类型 video 用内置播放页 /play 包一层 <video>。
// - 视频文件丢在 ./files/，门户直接流式提供；静态网页游戏（如排队游戏）放在 ./games/ 下。
//   两对都走门户同一个地址，平板只认门户一个网址，最简单。
// - 局域网玩 Node 游戏时，资源网址直接填 http://局域网IP:8787/ 这种绝对地址；
//   平板不在身边时用 ngrok 穿透门户，视频和静态游戏照常走门户，Node 游戏可单独再穿一个。
package main

import (
	"embed"
	"encoding/json"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"
)

//go:embed static
var staticFS embed.FS

const dbFile = "portal.db.json"

type Resource struct {
	ID        int64  `json:"id"`
	Remark    string `json:"remark"`
	URL       string `json:"url"`
	Type      string `json:"type"` // "game" | "video"
	CreatedAt int64  `json:"created_at"`
}

type DB struct {
	Resources []Resource `json:"resources"`
	NextID    int64      `json:"next_id"`
}

var db DB

func loadDB() {
	db = DB{NextID: 1}
	data, err := os.ReadFile(dbFile)
	if err != nil {
		return
	}
	_ = json.Unmarshal(data, &db)
}

func saveDB() {
	data, _ := json.MarshalIndent(db, "", "  ")
	_ = os.WriteFile(dbFile, data, 0644)
}

func lanIP() string {
	addrs, err := net.InterfaceAddrs()
	if err != nil {
		return "127.0.0.1"
	}
	best := "127.0.0.1"
	for _, a := range addrs {
		ip, ok := a.(*net.IPNet)
		if !ok || ip.IP.IsLoopback() {
			continue
		}
		s := ip.IP.String()
		if strings.HasPrefix(s, "192.168.") || strings.HasPrefix(s, "10.") {
			best = s
			break
		}
	}
	return best
}

func main() {
	loadDB()
	port := os.Getenv("PORT")
	if port == "" {
		port = "8090"
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/" {
			serveStatic(w, r, "static/portal.html")
			return
		}
		http.NotFound(w, r)
	})
	mux.HandleFunc("/admin", func(w http.ResponseWriter, r *http.Request) {
		serveStatic(w, r, "static/admin.html")
	})
	mux.HandleFunc("/play", func(w http.ResponseWriter, r *http.Request) {
		serveStatic(w, r, "static/play.html")
	})
	mux.HandleFunc("/api/resources", apiResources)
	mux.Handle("/files/", http.StripPrefix("/files/", http.FileServer(http.Dir("./files"))))
	mux.Handle("/games/", http.StripPrefix("/games/", http.FileServer(http.Dir("./games"))))

	ip := lanIP()
	log.Printf("学习门户已启动  http://%s:%s/  （管理 http://%s:%s/admin）", ip, port, ip, port)
	srv := &http.Server{Addr: ":" + port, Handler: mux, ReadHeaderTimeout: 10 * time.Second}
	if err := srv.ListenAndServe(); err != nil {
		log.Fatal(err)
	}
}

func serveStatic(w http.ResponseWriter, r *http.Request, name string) {
	data, err := staticFS.ReadFile(name)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	if strings.HasSuffix(name, ".html") {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
	}
	w.Header().Set("Cache-Control", "no-store")
	_, _ = w.Write(data)
}

func apiResources(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	switch r.Method {
	case http.MethodGet:
		_ = json.NewEncoder(w).Encode(db.Resources)
	case http.MethodPost:
		var rsc Resource
		body, _ := io.ReadAll(r.Body)
		if err := json.Unmarshal(body, &rsc); err != nil {
			http.Error(w, err.Error(), 400)
			return
		}
		if rsc.Type != "video" {
			rsc.Type = "game"
		}
		if strings.TrimSpace(rsc.Remark) == "" || strings.TrimSpace(rsc.URL) == "" {
			http.Error(w, "remark and url required", 400)
			return
		}
		rsc.ID = db.NextID
		db.NextID++
		rsc.CreatedAt = time.Now().Unix()
		db.Resources = append(db.Resources, rsc)
		saveDB()
		_ = json.NewEncoder(w).Encode(rsc)
	case http.MethodDelete:
		idStr := r.URL.Query().Get("id")
		id, _ := strconv.ParseInt(idStr, 10, 64)
		kept := db.Resources[:0]
		for _, x := range db.Resources {
			if x.ID != id {
				kept = append(kept, x)
			}
		}
		db.Resources = kept
		saveDB()
		_ = json.NewEncoder(w).Encode(map[string]bool{"ok": true})
	default:
		http.Error(w, "method not allowed", 405)
	}
}
