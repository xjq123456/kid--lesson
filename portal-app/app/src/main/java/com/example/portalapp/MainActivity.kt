package com.example.portalapp

import android.annotation.SuppressLint
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.view.KeyEvent
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import androidx.appcompat.app.AppCompatActivity
import java.util.Locale

/**
 * 一个最小的 WebView 壳。
 *
 * 流程：
 *  - 首次打开没有保存过网址 → 显示输入面板，预填一个默认局域网地址，改完点"打开"保存并加载。
 *  - 以后打开直接加载保存的门户网址，看到资源卡片，点哪个玩哪个 / 看哪个。
 *  - 顶部一个"改网址"按钮，随时切换到 ngrok 链接。
 *
 * 刻意把所有 WebView 设置都开足（JS、DOM storage、宽视口、混合内容、内联视频），
 * 这样排队的网页游戏和视频播放页都能在 WebView 里直接跑，不需要额外适配。
 */
class MainActivity : AppCompatActivity() {

    private lateinit var web: WebView
    private lateinit var panel: LinearLayout
    private lateinit var etUrl: EditText
    private lateinit var btnGo: Button
    private lateinit var btnEdit: Button

    private val prefs by lazy { getSharedPreferences("portal", MODE_PRIVATE) }
    private var ttsBridge: TtsBridge? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        web = findViewById(R.id.web)
        panel = findViewById(R.id.panel)
        etUrl = findViewById(R.id.etUrl)
        btnGo = findViewById(R.id.btnGo)
        btnEdit = findViewById(R.id.btnEdit)

        // 默认填一个局域网占位地址，省得空白不知道怎么填
        etUrl.setText(prefs.getString("url", getString(R.string.default_url)))

        setupWebView()

        btnGo.setOnClickListener {
            val u = etUrl.text.toString().trim()
            if (u.isNotEmpty()) {
                prefs.edit().putString("url", u).apply()
                panel.visibility = View.GONE
                web.loadUrl(u)
            }
        }
        btnEdit.setOnClickListener { showPanel() }

        val saved = prefs.getString("url", null)
        if (saved != null && saved.isNotEmpty()) {
            web.loadUrl(saved)
        } else {
            showPanel()
        }
    }

    private fun showPanel() {
        etUrl.setText(prefs.getString("url", getString(R.string.default_url)))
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
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean = false
        }
        web.webChromeClient = WebChromeClient()   // 视频全屏、alert 等正常
        web.isFocusable = true
        web.isFocusableInTouchMode = true
        // 平板 WebView 里的 speechSynthesis 经常没有中文语音。改用系统语音引擎，华为/荣耀都自带。
        ttsBridge = TtsBridge(this)
        web.addJavascriptInterface(ttsBridge!!, "AndroidTTS")
    }

    override fun onDestroy() {
        web.removeJavascriptInterface("AndroidTTS")
        ttsBridge?.shutdown()
        super.onDestroy()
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
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "portal")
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
