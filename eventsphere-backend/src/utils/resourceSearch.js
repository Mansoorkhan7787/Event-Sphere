const searchFields = {
  Expo: ['title', 'city', 'venue', 'category'],
  ExhibitorApplication: ['companyDetails.companyName', 'productsDescription'],
  Booth: ['boothNumber', 'category'],
  Product: ['name', 'category', 'type'],
  Staff: ['fullName', 'designation'],
  EventRegistration: ['registrationNumber'],
}

const idFields = {
  ExhibitorApplication: ['expoId'],
  Booth: ['expoId'],
  Product: ['boothId'],
  Staff: ['boothId'],
  EventRegistration: ['expoId'],
}

export function escapedSearch(value) {
  if (typeof value !== 'string') return ''
  // Treat characters such as "." and "*" as text, not as search patterns.
  return Array.from(value.trim().slice(0, 100), (char) =>
    '.*+?^${}()|[]'.includes(char) || char.charCodeAt(0) === 92 ? `\\${char}` : char,
  ).join('')
}

export function resourceSearch(modelName, value) {
  const term = escapedSearch(value)
  if (!term) return null
  const fields = searchFields[modelName]
  if (!fields) return null
  return [
    ...fields.map((field) => ({ [field]: { $regex: term, $options: 'i' } })),
    ...(idFields[modelName] || []).map((field) => ({
      $expr: {
        $regexMatch: {
          input: { $ifNull: [{ $toString: `$${field}` }, ''] },
          regex: term,
          options: 'i',
        },
      },
    })),
  ]
}
