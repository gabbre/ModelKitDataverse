package com.gabbre.mknative

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.os.Build
import android.util.Base64
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream
import java.security.MessageDigest

class MkNativeModule : Module() {
  private fun b64(s: String): ByteArray = Base64.decode(s, Base64.DEFAULT)
  private fun b64(b: ByteArray): String = Base64.encodeToString(b, Base64.NO_WRAP)

  /** Testo arrivato da "Condividi"; viene tolto dall'intent per non riaprirlo due volte. */
  private fun takeShared(intent: Intent?): String? {
    if (intent?.action != Intent.ACTION_SEND) return null
    val parts = listOf(Intent.EXTRA_TEXT, Intent.EXTRA_SUBJECT).mapNotNull { intent.getCharSequenceExtra(it) }
    intent.action = Intent.ACTION_MAIN
    intent.removeExtra(Intent.EXTRA_TEXT)
    intent.removeExtra(Intent.EXTRA_SUBJECT)
    return parts.joinToString(" ").ifBlank { null }
  }

  override fun definition() = ModuleDefinition {
    Name("MkNative")
    Events("onShared")

    AsyncFunction("derive") { password: String, salt: String, iterations: Int ->
      b64(MkCipher.derive(password, b64(salt), iterations))
    }
    AsyncFunction("decrypt") { file: String, key: String, salt: String ->
      MkCipher.decrypt(b64(file), b64(key), b64(salt))?.let { b64(it) }
    }
    AsyncFunction("encrypt") { plain: String, key: String, salt: String ->
      b64(MkCipher.encrypt(b64(plain), b64(key), b64(salt)))
    }
    AsyncFunction("sha1") { data: String ->
      MessageDigest.getInstance("SHA-1").digest(b64(data)).joinToString("") { "%02x".format(it) }
    }
    AsyncFunction("trimWhite") { image: String ->
      val bytes = b64(image)
      val src = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
        ?: throw CodedException("ERR_IMAGE", "Immagine non leggibile", null)
      // sfondo bianco sotto le trasparenze, come fa il sito
      val flat = Bitmap.createBitmap(src.width, src.height, Bitmap.Config.ARGB_8888)
      Canvas(flat).apply { drawColor(Color.WHITE); drawBitmap(src, 0f, 0f, null) }
      val px = IntArray(flat.width * flat.height)
      flat.getPixels(px, 0, flat.width, 0, 0, flat.width, flat.height)
      WhiteTrim.find(px, flat.width, flat.height)?.let { box ->
        val out = ByteArrayOutputStream()
        Bitmap.createBitmap(flat, box.left, box.top, box.width, box.height)
          .compress(Bitmap.CompressFormat.JPEG, 82, out)
        b64(out.toByteArray())
      }
    }

    // Colori ricavati dallo sfondo del telefono (Android 12+): "a1_600" -> "#rrggbb"
    Function("systemColors") {
      val res = appContext.reactContext?.resources
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || res == null) return@Function emptyMap<String, String>()
      val families = mapOf("a1" to "accent1", "a2" to "accent2", "n1" to "neutral1", "n2" to "neutral2")
      val tones = listOf(0, 10, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000)
      families.flatMap { (short, name) ->
        tones.mapNotNull { tone ->
          val id = res.getIdentifier("system_${name}_$tone", "color", "android")
          if (id == 0) null else "${short}_$tone" to "#%06x".format(res.getColor(id, null) and 0xFFFFFF)
        }
      }.toMap()
    }

    Function("takeShared") { takeShared(appContext.currentActivity?.intent) }
    OnNewIntent { intent -> takeShared(intent)?.let { sendEvent("onShared", mapOf("text" to it)) } }
  }
}
