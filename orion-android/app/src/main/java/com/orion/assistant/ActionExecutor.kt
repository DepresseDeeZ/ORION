package com.orion.assistant

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.AlarmClock
import android.provider.Settings
import org.json.JSONObject
import java.net.URLEncoder

/**
 * Executes real Android OS actions requested by ORION's AI brain or instant voice shortcuts.
 * Every method returns a JSON string: { "ok": true/false, "message": "..." }.
 */
class ActionExecutor(private val context: Context) {

    fun execute(action: String, argsJson: String): String {
        return try {
            val args = if (argsJson.isBlank()) JSONObject() else JSONObject(argsJson)
            when (action) {
                "open_url" -> openUrl(args.optString("url"))
                "open_app" -> openApp(args.optString("name"))
                "play_media" -> playMedia(args.optString("query"), args.optString("app", "youtube"))
                "web_search" -> webSearch(args.optString("query"))
                "set_alarm" -> setAlarm(args.optInt("hour", -1), args.optInt("minute", 0), args.optString("label", "ORION"))
                "set_timer" -> setTimer(args.optInt("seconds", 0), args.optString("label", "ORION"))
                "open_maps" -> openMaps(args.optString("query"))
                "send_sms" -> sendSms(args.optString("to"), args.optString("body"))
                "dial_number" -> dialNumber(args.optString("number"))
                "share_text" -> shareText(args.optString("text"), args.optString("title", "ORION Note"))
                "copy_text" -> copyText(args.optString("text"))
                else -> err("Unknown action: $action")
            }
        } catch (e: Exception) {
            err(e.message ?: "Action failed")
        }
    }

    private fun openUrl(raw: String): String {
        val url = raw.trim().let {
            if (it.startsWith("http://") || it.startsWith("https://")) it else "https://$it"
        }
        val uri = Uri.parse(url)
        if (uri.scheme != "http" && uri.scheme != "https") return err("Only http/https URLs are allowed.")
        val intent = Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        return ok("Opened $url")
    }

    private fun openApp(name: String): String {
        val target = name.trim().lowercase()
        if (target.isEmpty()) return err("No app name provided.")

        when {
            target.contains("setting") -> {
                context.startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                return ok("Opened Settings")
            }
            target == "camera" -> {
                val cam = Intent("android.media.action.IMAGE_CAPTURE").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                if (cam.resolveActivity(context.packageManager) != null) {
                    context.startActivity(cam)
                    return ok("Opened Camera")
                }
            }
        }

        val pm = context.packageManager
        val launcherIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = pm.queryIntentActivities(launcherIntent, 0)
        val match = apps.firstOrNull {
            it.loadLabel(pm).toString().lowercase() == target
        } ?: apps.firstOrNull {
            it.loadLabel(pm).toString().lowercase().contains(target) ||
                it.activityInfo.packageName.lowercase().contains(target)
        }

        if (match != null) {
            val launch = pm.getLaunchIntentForPackage(match.activityInfo.packageName)
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(launch)
                return ok("Opened ${match.loadLabel(pm)}")
            }
        }
        return err("Couldn't find an installed app matching \"$name\".")
    }

    private fun playMedia(query: String, app: String): String {
        val q = query.trim()
        if (q.isEmpty()) return err("No song or video specified.")
        val enc = URLEncoder.encode(q, "UTF-8")
        val uri = if (app.lowercase().contains("spotify")) {
            Uri.parse("spotify:search:$enc")
        } else {
            Uri.parse("https://www.youtube.com/results?search_query=$enc")
        }
        return try {
            context.startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            ok("Searching \"$q\" on ${if (app.lowercase().contains("spotify")) "Spotify" else "YouTube"}")
        } catch (_: Exception) {
            openUrl("https://www.youtube.com/results?search_query=$enc")
        }
    }

    private fun webSearch(query: String): String {
        val q = query.trim()
        if (q.isEmpty()) return err("Empty search query.")
        val enc = URLEncoder.encode(q, "UTF-8")
        return openUrl("https://www.google.com/search?q=$enc")
    }

    private fun setAlarm(hour: Int, minute: Int, label: String): String {
        if (hour !in 0..23 || minute !in 0..59) return err("Invalid alarm time.")
        val intent = Intent(AlarmClock.ACTION_SET_ALARM).apply {
            putExtra(AlarmClock.EXTRA_HOUR, hour)
            putExtra(AlarmClock.EXTRA_MINUTES, minute)
            putExtra(AlarmClock.EXTRA_MESSAGE, label.ifBlank { "ORION" })
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return ok("Set alarm for %02d:%02d".format(hour, minute))
    }

    private fun setTimer(seconds: Int, label: String): String {
        if (seconds <= 0) return err("Timer length must be positive.")
        val intent = Intent(AlarmClock.ACTION_SET_TIMER).apply {
            putExtra(AlarmClock.EXTRA_LENGTH, seconds)
            putExtra(AlarmClock.EXTRA_MESSAGE, label.ifBlank { "ORION" })
            putExtra(AlarmClock.EXTRA_SKIP_UI, false)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return ok("Started timer for ${seconds}s")
    }

    private fun openMaps(query: String): String {
        val enc = URLEncoder.encode(query.trim(), "UTF-8")
        val uri = Uri.parse("geo:0,0?q=$enc")
        return try {
            context.startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            ok("Opened Maps for \"$query\"")
        } catch (_: Exception) {
            openUrl("https://maps.google.com/?q=$enc")
        }
    }

    private fun sendSms(to: String, body: String): String {
        val uri = Uri.parse("smsto:${Uri.encode(to.trim())}")
        val intent = Intent(Intent.ACTION_SENDTO, uri).apply {
            putExtra("sms_body", body)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        return ok("Opened Messages draft")
    }

    private fun dialNumber(number: String): String {
        val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:${Uri.encode(number.trim())}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        return ok("Opened Dialer")
    }

    private fun shareText(text: String, title: String): String {
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, title)
            putExtra(Intent.EXTRA_TEXT, text)
        }
        context.startActivity(Intent.createChooser(intent, title).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        return ok("Opened share sheet")
    }

    private fun copyText(text: String): String {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText("ORION", text))
        return ok("Copied to clipboard")
    }

    private fun ok(msg: String) = JSONObject().put("ok", true).put("message", msg).toString()
    private fun err(msg: String) = JSONObject().put("ok", false).put("message", msg).toString()
}
