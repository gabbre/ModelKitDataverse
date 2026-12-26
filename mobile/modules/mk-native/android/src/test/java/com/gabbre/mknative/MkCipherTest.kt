package com.gabbre.mknative

import java.util.Base64
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** I valori attesi sono stati prodotti dal codice del sito. */
class MkCipherTest {
  private fun b(s: String) = Base64.getDecoder().decode(s)
  private val salt = b("YwGMb/AmCjpRumlfTe3r5A==")
  private val key = b("Q01PNNQJbMi5s6mWeFExeRcbIOpuBhNbo4gjMtWY7IYQse/QQ1Gi9QlPbQ3wwfoF/ZOskeksjEl/B/rx3i8kdA==")
  private val file = b("TUsxClob13ZRxe5BNcFo7cRvJm78VbpqslGNr9kNo4vrr+hypApdgIz/C4wV9vcrwjcIEjz7IWAVBeqAsCa2SE7icU1ImIszFrw6krCevsyP8DJmgNgTSShEFrKv0DEt+wmGZnj0SOrvCN5mBCyLPEyqCSU=")
  private val text = "Catalogo più lungo di trentadue byte, così usa più blocchi ✓"

  @Test fun chiaveUgualeAlSito() = assertArrayEquals(key, MkCipher.derive("prova però ✓", salt, 1000))

  @Test fun leggeIFileDelSito() = assertEquals(text, String(MkCipher.decrypt(file, key, salt)!!))

  @Test fun scriveComeIlSito() =
    assertArrayEquals(file, MkCipher.encrypt(text.toByteArray(), key, salt, file.copyOfRange(3, 19)))

  @Test fun rifiutaChiaveSbagliataOFileRovinato() {
    assertNull(MkCipher.decrypt(file, ByteArray(64), salt))
    assertNull(MkCipher.decrypt(file.copyOf().also { it[60] = (it[60] + 1).toByte() }, key, salt))
    assertNull(MkCipher.decrypt(ByteArray(10), key, salt))
  }

  @Test fun togliIBordiBianchi() {
    val w = 100
    val h = 80
    val px = IntArray(w * h) { i -> if (i % w in 5..94 && i / w in 6..73) 0xFF203040.toInt() else -1 }
    val box = WhiteTrim.find(px, w, h)!!
    assertEquals(listOf(7, 8, 86, 64), listOf(box.left, box.top, box.width, box.height))
    assertNull(WhiteTrim.find(IntArray(w * h) { 0xFF203040.toInt() }, w, h))
  }
}
