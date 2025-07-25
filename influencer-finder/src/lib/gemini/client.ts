import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export const textModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
export const embeddingModel = genAI.getGenerativeModel({ model: 'text-embedding-004' })

export async function generateEmbedding(text: string): Promise<number[]> {
  const result = await embeddingModel.embedContent(text)
  return result.embedding.values
}

export async function generateMatchReason(
  productDescription: string,
  influencerBio: string,
  topics: string[]
): Promise<string> {
  const prompt = `
You are an expert at matching micro-SaaS products with relevant influencers.

Product: ${productDescription}
Influencer Bio: ${influencerBio}
Influencer Topics: ${topics.join(', ')}

Explain in 2-3 sentences why this influencer would be a good match for promoting this product. Focus on audience alignment, topic relevance, and potential value for both parties.
`

  const result = await textModel.generateContent(prompt)
  return result.response.text()
}

export async function generateOutreachMessage(
  productDescription: string,
  influencerName: string,
  influencerBio: string,
  userNotes?: string
): Promise<string> {
  const prompt = `
Write a personalized outreach message to an influencer for a micro-SaaS product.

Product: ${productDescription}
Influencer: ${influencerName}
Their Bio: ${influencerBio}
Additional Context: ${userNotes || 'None'}

Write a concise, personalized message that:
- Addresses them by name
- Shows you've researched their content
- Clearly explains the product value
- Proposes specific collaboration
- Keeps it under 150 words
- Sounds authentic, not overly salesy

Return only the message text, no subject line or extra formatting.
`

  const result = await textModel.generateContent(prompt)
  return result.response.text()
}
