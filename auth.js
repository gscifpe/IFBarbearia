const { promisify } = require('node:util')
const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto')

const scryptAsync = promisify(scrypt)
const KEY_LENGTH = 64

async function hashPassword(password) {
    const salt = randomBytes(16)
    const key = await scryptAsync(password, salt, KEY_LENGTH)
    return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`
}

function isHashedPassword(value) {
    return typeof value === 'string' && /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/i.test(value)
}

async function verifyPassword(password, storedPassword) {
    if (typeof password !== 'string' || typeof storedPassword !== 'string') return false

    if (isHashedPassword(storedPassword)) {
        const [, saltHex, keyHex] = storedPassword.split('$')
        const salt = Buffer.from(saltHex, 'hex')
        const expectedKey = Buffer.from(keyHex, 'hex')
        const actualKey = await scryptAsync(password, salt, expectedKey.length)
        return timingSafeEqual(expectedKey, actualKey)
    }

    if (storedPassword.startsWith('scrypt$')) return false
    const submitted = Buffer.from(password)
    const legacy = Buffer.from(storedPassword)
    return submitted.length === legacy.length && timingSafeEqual(submitted, legacy)
}

module.exports = { hashPassword, isHashedPassword, verifyPassword }
