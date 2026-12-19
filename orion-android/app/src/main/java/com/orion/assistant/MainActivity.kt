package com.orion.assistant

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.util.Locale

class MainActivity : AppCompatActivity(), TextToSpeech.OnInitListener {

    private lateinit var webView: WebView
    private lateinit var actions: ActionExecutor
    private var speechRecognizer: SpeechRecognizer? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var pendingListen = false

    private val prefs by lazy { getSharedPreferences("orion_prefs", MODE_PRIVATE) }

    companion object {
        private const val REQ_AUDIO = 4201
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        actions = ActionExecutor(this)
        tts = TextToSpeech(this, this)

        window.statusBarColor = Color.parseColor("#F6F6F3")
        window.navigationBarColor = Color.parseColor("#F6F6F3")
        androidx.core.view.WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = true
            isAppearanceLightNavigationBars = true
        }

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#F6F6F3"))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.allowFileAccess = true
            settings.allowContentAccess = true
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            webViewClient = WebViewClient()
            webChromeClient = WebChromeClient()
            addJavascriptInterface(OrionBridge(), "OrionNative")
        }

        setContentView(webView)
        webView.loadUrl("file:///android_asset/index.html")
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts?.language = Locale.getDefault()
            tts?.setSpeechRate(1.03f)
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {
                    emitJs("window.__orionTtsStart && window.__orionTtsStart()")
                }
                override fun onDone(utteranceId: String?) {
                    emitJs("window.__orionTtsDone && window.__orionTtsDone()")
                }
                @Deprecated("Deprecated in Java")
                override fun onError(utteranceId: String?) {
                    emitJs("window.__orionTtsDone && window.__orionTtsDone()")
                }
            })
            ttsReady = true
        }
    }

    private fun startListeningInternal() {
        runOnUiThread {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED
            ) {
                pendingListen = true
                ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.RECORD_AUDIO), REQ_AUDIO)
                return@runOnUiThread
            }
            if (!SpeechRecognizer.isRecognitionAvailable(this)) {
                emitJs("window.__orionSpeechError && window.__orionSpeechError('Speech recognition unavailable on this device')")
                return@runOnUiThread
            }
            stopListeningInternal()
            val sr = SpeechRecognizer.createSpeechRecognizer(this)
            speechRecognizer = sr
            sr.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    emitJs("window.__orionSpeechState && window.__orionSpeechState('listening')")
                }
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {
                    val lvl = ((rmsdB + 2f) / 12f).coerceIn(0f, 1f)
                    emitJs("window.__orionMicLevel && window.__orionMicLevel($lvl)")
                }
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {
                    emitJs("window.__orionSpeechState && window.__orionSpeechState('processing')")
                }
                override fun onError(error: Int) {
                    val msg = when (error) {
                        SpeechRecognizer.ERROR_NO_MATCH,
                        SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "timeout"
                        SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "permission"
                        SpeechRecognizer.ERROR_NETWORK,
                        SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> "network"
                        else -> "error_$error"
                    }
                    emitJs("window.__orionSpeechError && window.__orionSpeechError('$msg')")
                }
                override fun onResults(results: Bundle?) {
                    val text = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: ""
                    val q = JSONObject.quote(text)
                    emitJs("window.__orionSpeechResult && window.__orionSpeechResult($q, true)")
                }
                override fun onPartialResults(partialResults: Bundle?) {
                    val text = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull() ?: ""
                    val q = JSONObject.quote(text)
                    emitJs("window.__orionSpeechResult && window.__orionSpeechResult($q, false)")
                }
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
            }
            sr.startListening(intent)
        }
    }

    private fun stopListeningInternal() {
        runOnUiThread {
            try {
                speechRecognizer?.stopListening()
                speechRecognizer?.destroy()
            } catch (_: Exception) {}
            speechRecognizer = null
        }
    }

    private fun speakInternal(text: String) {
        if (!ttsReady) {
            emitJs("window.__orionTtsDone && window.__orionTtsDone()")
            return
        }
        val clean = text.replace(Regex("[*_`#\\[\\]]"), " ").replace(Regex("\\s+"), " ").trim()
        if (clean.isEmpty()) {
            emitJs("window.__orionTtsDone && window.__orionTtsDone()")
            return
        }
        tts?.speak(clean, TextToSpeech.QUEUE_FLUSH, null, "orion_${System.currentTimeMillis()}")
    }

    private fun stopSpeakInternal() {
        tts?.stop()
    }

    private fun emitJs(code: String) {
        runOnUiThread {
            if (::webView.isInitialized) webView.evaluateJavascript(code, null)
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_AUDIO && grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED && pendingListen) {
            pendingListen = false
            startListeningInternal()
        } else if (requestCode == REQ_AUDIO) {
            pendingListen = false
            emitJs("window.__orionSpeechError && window.__orionSpeechError('permission')")
        }
    }

    override fun onDestroy() {
        stopListeningInternal()
        tts?.stop()
        tts?.shutdown()
        super.onDestroy()
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack()
        else @Suppress("DEPRECATION") super.onBackPressed()
    }

    inner class OrionBridge {
        @JavascriptInterface
        fun startListening() = startListeningInternal()

        @JavascriptInterface
        fun stopListening() = stopListeningInternal()

        @JavascriptInterface
        fun speak(text: String) = speakInternal(text)

        @JavascriptInterface
        fun stopSpeaking() = stopSpeakInternal()

        @JavascriptInterface
        fun runAction(action: String, argsJson: String): String = actions.execute(action, argsJson)

        @JavascriptInterface
        fun getSetting(key: String, fallback: String): String = prefs.getString(key, fallback) ?: fallback

        @JavascriptInterface
        fun setSetting(key: String, value: String) {
            prefs.edit().putString(key, value).apply()
        }

        @JavascriptInterface
        fun setSystemTheme(isDark: Boolean) {
            runOnUiThread {
                val bg = Color.parseColor(if (isDark) "#0E0E10" else "#F6F6F3")
                window.statusBarColor = bg
                window.navigationBarColor = bg
                if (::webView.isInitialized) webView.setBackgroundColor(bg)
                androidx.core.view.WindowInsetsControllerCompat(window, window.decorView).apply {
                    isAppearanceLightStatusBars = !isDark
                    isAppearanceLightNavigationBars = !isDark
                }
            }
        }
    }
}
