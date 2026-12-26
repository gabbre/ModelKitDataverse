package com.gabbre.mknative

import java.nio.ByteBuffer
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/**
 * Stesso formato dei file .enc del sito (index.html):
 * "MK1" + nonce(16) + HMAC-SHA256(32) + dati, con HMAC su sale+nonce+dati.
 * Chiave di 64 byte: i primi 32 cifrano, gli altri 32 autenticano.
 */
object MkCipher {
  private val MAGIC = byteArrayOf(77, 75, 49)
  private const val HEAD = 3 + 16 + 32

  private fun hmac(key: ByteArray): Mac =
    Mac.getInstance("HmacSHA256").apply { init(SecretKeySpec(key, "HmacSHA256")) }

  /** PBKDF2-HMAC-SHA256, 64 byte. Scritto a mano per avere sempre la password in UTF-8. */
  fun derive(password: String, salt: ByteArray, iterations: Int): ByteArray {
    val mac = hmac(password.toByteArray(Charsets.UTF_8))
    val out = ByteArray(64)
    for (block in 1..2) {
      mac.update(salt)
      var u = mac.doFinal(byteArrayOf(0, 0, 0, block.toByte()))
      val t = u.copyOf()
      repeat(iterations - 1) {
        u = mac.doFinal(u)
        for (j in t.indices) t[j] = (t[j].toInt() xor u[j].toInt()).toByte()
      }
      t.copyInto(out, (block - 1) * 32)
    }
    return out
  }

  /** Flusso: blocco b = SHA-256(chiave(32) + nonce(16) + b in big endian). */
  private fun stream(encKey: ByteArray, nonce: ByteArray, src: ByteArray): ByteArray {
    val sha = MessageDigest.getInstance("SHA-256")
    val buf = ByteBuffer.allocate(52).put(encKey).put(nonce)
    val out = ByteArray(src.size)
    var block = 0
    var i = 0
    while (i < src.size) {
      buf.putInt(48, block++)
      val h = sha.digest(buf.array())
      val n = minOf(32, src.size - i)
      for (j in 0 until n) out[i + j] = (src[i + j].toInt() xor h[j].toInt()).toByte()
      i += 32
    }
    return out
  }

  private fun tag(key: ByteArray, salt: ByteArray, nonce: ByteArray, data: ByteArray): ByteArray =
    hmac(key.copyOfRange(32, 64)).run { update(salt); update(nonce); doFinal(data) }

  fun encrypt(
    plain: ByteArray,
    key: ByteArray,
    salt: ByteArray,
    nonce: ByteArray = ByteArray(16).also { SecureRandom().nextBytes(it) }
  ): ByteArray {
    val data = stream(key.copyOfRange(0, 32), nonce, plain)
    return MAGIC + nonce + tag(key, salt, nonce, data) + data
  }

  /** null se la chiave e' sbagliata o il file e' rovinato. */
  fun decrypt(file: ByteArray, key: ByteArray, salt: ByteArray): ByteArray? {
    if (file.size < HEAD || !file.copyOfRange(0, 3).contentEquals(MAGIC)) return null
    val nonce = file.copyOfRange(3, 19)
    val data = file.copyOfRange(HEAD, file.size)
    if (!MessageDigest.isEqual(file.copyOfRange(19, HEAD), tag(key, salt, nonce, data))) return null
    return stream(key.copyOfRange(0, 32), nonce, data)
  }
}
