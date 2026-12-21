export function publicJson(schema) {
  const transform = (_document, value) => {
    value.id = String(value._id)
    delete value._id
    delete value.__v
    delete value.passwordHash
    return value
  }
  schema.set('toJSON', { virtuals: true, transform })
  schema.set('toObject', { virtuals: true, transform })
}

