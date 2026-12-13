package com.example.portalapp

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.app.DownloadManager
import android.media.AudioManager
import android.media.MediaRecorder
import android.media.ToneGenerator
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.Settings
import android.provider.MediaStore
import android.speech.tts.TextToSpeech
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.view.inputmethod.InputMethodManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.URLUtil
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.ValueCallback
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.util.Base64
import java.security.MessageDigest
import javax.crypto.Cipher
import javax.crypto.spec.IvParameterSpec
import javax.crypto.spec.SecretKeySpec
import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.Locale

/**
 * 一个最小的 WebView 壳。
 *
 * 流程：
 *  - 打开就去读公网上的 go.txt，截取里面的穿透地址再进入门户。
 *  - 读不到或页面进不去，才出现确认。确认仍进不去，再改下面的网址。
 *  - 「改网址」在左下角，不挡右上角的学习按钮。
 *
 * 刻意把所有 WebView 设置都开足（JS、DOM storage、宽视口、混合内容、内联视频），
 * 这样排队的网页游戏和视频播放页都能在 WebView 里直接跑，不需要额外适配。
 */
class MainActivity : AppCompatActivity() {

    private lateinit var web: WebView
    private lateinit var panel: LinearLayout
    private lateinit var etUrl: EditText
    private lateinit var etKey: EditText
    private lateinit var panelTitle: TextView
    private lateinit var btnGo: Button
    private lateinit var btnEdit: Button

    private val prefs by lazy { getSharedPreferences("portal", MODE_PRIVATE) }
    private var ttsBridge: TtsBridge? = null
    private var pendingMic: PermissionRequest? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var cameraPhotoFile: File? = null
    private val photoPick = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val uri = if (result.resultCode == RESULT_OK) {
            result.data?.data ?: cameraPhotoFile?.let { FileProvider.getUriForFile(this, "${packageName}.fileprovider", it) }
        } else null
        finishPhotoPick(uri != null, uri)
    }
    private val micPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        val request = pendingMic
        pendingMic = null
        if (granted) request?.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
        else request?.deny()
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        web = findViewById(R.id.web)
        panel = findViewById(R.id.panel)
        etUrl = findViewById(R.id.etUrl)
        etKey = findViewById(R.id.etKey)
        panelTitle = findViewById(R.id.panelTitle)
        btnGo = findViewById(R.id.btnGo)
        btnEdit = findViewById(R.id.btnEdit)

        if (!prefs.getBoolean("use_public_pointer", false)) {
            prefs.edit().putString("url", getString(R.string.default_url)).putBoolean("use_public_pointer", true).apply()
        }
        etUrl.setText(pointer())
        etKey.setText(prefs.getString("aes_key", ""))

        setupWebView()

        btnGo.setOnClickListener {
            val key = etKey.text.toString()
            val u = etUrl.text.toString().trim()
            if (key.isBlank() || u.isEmpty()) return@setOnClickListener
            prefs.edit().putString("aes_key", key).putString("url", u).apply()
            openPortal()
        }
        btnEdit.setOnClickListener { showPanel(null) }

        if (prefs.getString("aes_key", "").isNullOrBlank()) showPanel(null)
        else openPortal()
    }

    /** 平板保存的是公网跳转文件，不是穿透地址本身。穿透地址变了也不用改平板。 */
    private fun pointer(): String {
        val saved = prefs.getString("url", null)
        return if (saved.isNullOrBlank()) getString(R.string.default_url) else saved
    }

    private fun savedKey(): String = prefs.getString("aes_key", "") ?: ""

    private fun openPortal() {
        val key = savedKey()
        if (key.isBlank()) {
            showPanel(null)
            return
        }
        panel.visibility = View.GONE
        val pointer = pointer()
        Thread {
            try {
                val conn = URL(pointer).openConnection() as HttpURLConnection
                conn.connectTimeout = 8000
                conn.readTimeout = 8000
                conn.instanceFollowRedirects = true
                if (conn.responseCode >= 400) throw java.io.IOException("bad")
                val text = conn.inputStream.bufferedReader().use { it.readText() }.trim()
                val dest = decryptTunnel(cipherText(text), key) ?: throw java.io.IOException("key")
                runOnUiThread {
                    rememberPortal(dest)
                    web.loadUrl(dest)
                    checkUpdate()
                }
            } catch (e: Exception) {
                val mismatch = e.message == "key"
                runOnUiThread { showPanel(if (mismatch) getString(R.string.key_mismatch) else null) }
            }
        }.start()
    }

    /** 码云接口把文件内容再包了一层 Base64。先取出里面的密文。 */
    private fun cipherText(body: String): String {
        val trimmed = body.trim()
        if (!trimmed.startsWith("{")) return trimmed
        return try {
            val content = JSONObject(trimmed).optString("content", "")
            if (content.isBlank()) trimmed
            else String(Base64.decode(content, Base64.DEFAULT), Charsets.UTF_8).trim()
        } catch (_: Exception) {
            trimmed
        }
    }

    /** go.txt 是 AES 密文：前 16 字节是向量，后面是地址。密钥用 SHA-256 变成 32 字节。 */
    private fun decryptTunnel(payload: String, passphrase: String): String? {
        return try {
            val raw = Base64.decode(payload.trim(), Base64.DEFAULT)
            if (raw.size <= 16) return null
            val keyBytes = MessageDigest.getInstance("SHA-256").digest(passphrase.toByteArray(Charsets.UTF_8))
            val cipher = Cipher.getInstance("AES/CBC/PKCS5Padding")
            cipher.init(
                Cipher.DECRYPT_MODE,
                SecretKeySpec(keyBytes, "AES"),
                IvParameterSpec(raw.copyOfRange(0, 16))
            )
            val text = String(cipher.doFinal(raw.copyOfRange(16, raw.size)), Charsets.UTF_8).trim()
            if (text.startsWith("http://") || text.startsWith("https://")) text else null
        } catch (_: Exception) {
            null
        }
    }

    private var portalOrigin: String? = null

    private fun rememberPortal(dest: String) {
        val uri = Uri.parse(dest)
        if (!uri.scheme.isNullOrEmpty() && !uri.authority.isNullOrEmpty()) {
            portalOrigin = uri.scheme + "://" + uri.authority
        }
    }

    private var lastErrorBack = 0L

    /** 麦克风在网页里失败时，系统会把整个画面换成错误页。立刻退回上一页，孩子还停在写字。 */
    private fun leaveErrorPage(view: WebView) {
        val now = System.currentTimeMillis()
        if (now - lastErrorBack < 800) return
        lastErrorBack = now
        view.post {
            if (view.canGoBack()) view.goBack()
            else showPanel(null)
        }
    }

    private fun showPanel(hint: String?) {
        etUrl.setText(pointer())
        if (etKey.text.isNullOrBlank()) etKey.setText(savedKey())
        panelTitle.text = hint ?: getString(R.string.panel_title)
        panel.visibility = View.VISIBLE
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        val s: WebSettings = web.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true            // 排队游戏的涂色本、语音合成要本地存储和 JS
        s.databaseEnabled = true
        s.allowFileAccess = true
        s.allowContentAccess = true
        s.loadWithOverviewMode = true
        s.useWideViewPort = true
        s.builtInZoomControls = true
        s.displayZoomControls = false
        s.mediaPlaybackRequiresUserGesture = false   // 视频可以自动播
        s.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW  // ngrok https 里引用 http 局域网资源也不拦
        s.cacheMode = WebSettings.LOAD_NO_CACHE     // 否则平板会一直用旧页面，点麦克风仍会跳到错误页
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean = false

            override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, errorResponse: WebResourceResponse) {
                if (request.isForMainFrame) leaveErrorPage(view)
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) leaveErrorPage(view)
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView,
                callback: ValueCallback<Array<Uri>>,
                params: FileChooserParams
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                val dir = File(cacheDir, "camera")
                dir.mkdirs()
                val photo = File(dir, "pick-${System.currentTimeMillis()}.jpg")
                cameraPhotoFile = photo
                val uri = FileProvider.getUriForFile(
                    this@MainActivity,
                    "${packageName}.fileprovider",
                    photo
                )
                val cameraIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                    putExtra(MediaStore.EXTRA_OUTPUT, uri)
                    addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                }
                val galleryIntent = Intent(Intent.ACTION_PICK).apply { type = "image/*" }
                val chooser = Intent.createChooser(cameraIntent, "拍照或选图片")
                chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(galleryIntent))
                try {
                    photoPick.launch(chooser)
                } catch (e: Exception) {
                    finishPhotoPick(false, null)
                }
                return true
            }

            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val resources = request.resources
                    var wantsAudio = false
                    if (resources != null) {
                        for (item in resources) {
                            if (item == PermissionRequest.RESOURCE_AUDIO_CAPTURE) wantsAudio = true
                        }
                    }
                    if (!wantsAudio) {
                        request.deny()
                        return@runOnUiThread
                    }
                    val granted = ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                    if (granted) {
                        request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                    } else {
                        pendingMic = request
                        micPermission.launch(Manifest.permission.RECORD_AUDIO)
                    }
                }
            }
        }
        web.isFocusable = true
        web.isFocusableInTouchMode = true
        // 平板 WebView 里的 speechSynthesis 经常没有中文语音。改用系统语音引擎，华为/荣耀都自带。
        ttsBridge = TtsBridge(this)
        web.addJavascriptInterface(ttsBridge!!, "AndroidTTS")
        web.addJavascriptInterface(RecBridge(this), "AndroidRec")
        web.addJavascriptInterface(ImeBridge(this, web), "AndroidIME")
        web.setDownloadListener { url, _, _, mime, _ ->
            try {
                val request = DownloadManager.Request(Uri.parse(url))
                request.setMimeType(mime)
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, URLUtil.guessFileName(url, null, mime))
                (getSystemService(DOWNLOAD_SERVICE) as DownloadManager).enqueue(request)
            } catch (_: Exception) {
            }
        }
    }

    /** 把系统拍照/选图的结果回传给网页的 input file，网页那条链路不用改。 */
    private fun finishPhotoPick(ok: Boolean, uri: Uri?) {
        val cb = filePathCallback ?: return
        filePathCallback = null
        cb.onReceiveValue(if (ok && uri != null) arrayOf(uri) else null)
    }

    override fun onDestroy() {
        web.removeJavascriptInterface("AndroidTTS")
        web.removeJavascriptInterface("AndroidRec")
        web.removeJavascriptInterface("AndroidIME")
        ttsBridge?.shutdown()
        super.onDestroy()
    }

    /** 打开时问门户要版本。比本机新、并且安装包已经放上，才提示升级。 */
    private fun checkUpdate() {
        val base = portalBase() ?: return
        Thread {
            try {
                val conn = URL("$base/api/app").openConnection() as HttpURLConnection
                conn.connectTimeout = 4000
                conn.readTimeout = 4000
                if (conn.responseCode != 200) return@Thread
                val json = JSONObject(conn.inputStream.bufferedReader().readText())
                val code = json.optInt("versionCode", 0)
                if (!json.optBoolean("ready") || code <= BuildConfig.VERSION_CODE) return@Thread
                val apkUrl = base + json.optString("url", "/apk/portal.apk")
                val title = json.optString("versionName", code.toString())
                val notes = json.optString("notes", "")
                runOnUiThread { askUpdate(apkUrl, title, notes) }
            } catch (_: Exception) {
            }
        }.start()
    }

    private fun portalBase(): String? = portalOrigin

    private fun askUpdate(apkUrl: String, versionName: String, notes: String) {
        val message = if (notes.isBlank()) "发现新版本 $versionName" else "发现新版本 $versionName\n$notes"
        AlertDialog.Builder(this)
            .setTitle("可以升级了")
            .setMessage(message)
            .setNegativeButton("以后再说", null)
            .setPositiveButton("升级") { _, _ ->
                if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
                    startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                } else {
                    downloadAndInstall(apkUrl)
                }
            }
            .show()
    }

    private fun downloadAndInstall(apkUrl: String) {
        Thread {
            try {
                val conn = URL(apkUrl).openConnection() as HttpURLConnection
                conn.connectTimeout = 8000
                conn.readTimeout = 60000
                val dir = File(cacheDir, "apk")
                dir.mkdirs()
                val file = File(dir, "update.apk")
                conn.inputStream.use { input ->
                    FileOutputStream(file).use { output -> input.copyTo(output) }
                }
                runOnUiThread { installApk(file) }
            } catch (_: Exception) {
            }
        }.start()
    }

    private fun installApk(file: File) {
        val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        startActivity(intent)
    }

    // 物理返回键：先在 WebView 里后退，回不去了再退出。门户里点进游戏再返回很常用。
    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BACK && web.canGoBack() && panel.visibility != View.VISIBLE) {
            web.goBack()
            return true
        }
        return super.onKeyDown(keyCode, event)
    }
}

/**
 * 网页里调用 AndroidTTS.speak("...") / AndroidTTS.tone("ok"|"bad")。
 * 平板系统语音比 WebView 自带的 speechSynthesis 稳，中文平板出厂就有。
 */
class TtsBridge(private val activity: AppCompatActivity) {
    private var tts: TextToSpeech? = null
    private var ready = false
    private var pending: String? = null
    private val tone = ToneGenerator(AudioManager.STREAM_MUSIC, 90)

    init {
        tts = TextToSpeech(activity) { status ->
            if (status != TextToSpeech.SUCCESS) return@TextToSpeech
            val result = tts?.setLanguage(Locale.CHINA)
            if (result == TextToSpeech.LANG_MISSING_DATA || result == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts?.setLanguage(Locale.CHINESE)
            }
            tts?.setSpeechRate(0.9f)
            ready = true
            pending?.let { say(it) }
            pending = null
        }
    }

    private fun say(text: String) {
        val params = android.os.Bundle()
        params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC)
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, params, "portal")
    }

    @JavascriptInterface
    fun speak(text: String) {
        activity.runOnUiThread {
            if (text.isEmpty()) {
                pending = null
                tts?.stop()
                return@runOnUiThread
            }
            if (!ready) {
                pending = text
                return@runOnUiThread
            }
            say(text)
        }
    }

    @JavascriptInterface
    fun tone(kind: String) {
        val id = if (kind == "bad") ToneGenerator.TONE_PROP_NACK else ToneGenerator.TONE_PROP_ACK
        tone.startTone(id, 160)
    }

    fun shutdown() {
        tts?.stop()
        tts?.shutdown()
        tone.release()
    }
}

/** 网页在 http 局域网里不能直接用浏览器录音，所以由系统自己录。 */
class RecBridge(private val activity: AppCompatActivity) {
    private var recorder: MediaRecorder? = null
    private var file: File? = null

    @JavascriptInterface
    fun start(): Boolean = onMain {
        try {
            val out = File(activity.cacheDir, "ask.m4a")
            if (out.exists()) out.delete()
            val rec = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(activity) else MediaRecorder()
            rec.setAudioSource(MediaRecorder.AudioSource.MIC)
            rec.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            rec.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            rec.setOutputFile(out.absolutePath)
            rec.prepare()
            rec.start()
            recorder = rec
            file = out
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun stop(): String = onMain {
        try {
            recorder?.stop()
            recorder?.release()
            recorder = null
            val data = file?.readBytes() ?: return@onMain ""
            android.util.Base64.encodeToString(data, android.util.Base64.NO_WRAP)
        } catch (_: Exception) {
            recorder?.release()
            recorder = null
            ""
        }
    }

    private fun <T> onMain(block: () -> T): T {
        if (android.os.Looper.myLooper() == android.os.Looper.getMainLooper()) return block()
        val latch = CountDownLatch(1)
        var value: T? = null
        activity.runOnUiThread {
            value = block()
            latch.countDown()
        }
        latch.await(4, TimeUnit.SECONDS)
        @Suppress("UNCHECKED_CAST")
        return value as T
    }
}

/** 点麦克风时把系统输入法叫出来。话筒在输入法自己的键盘上，识别好的字会写进提问框。 */
class ImeBridge(private val activity: AppCompatActivity, private val web: WebView) {
    @JavascriptInterface
    fun show() {
        activity.runOnUiThread {
            web.requestFocus()
            val imm = activity.getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
            imm.showSoftInput(web, InputMethodManager.SHOW_IMPLICIT)
        }
    }
}
