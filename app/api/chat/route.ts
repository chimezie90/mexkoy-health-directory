import { NextRequest } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { AI_DOCTOR_SYSTEM_PROMPT } from "@/lib/ai/system-prompt"
import { auth } from "@/lib/auth"

const anthropic = new Anthropic()

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const body = await request.json()
    const { messages, sessionId } = body

    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: "Messages array is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      )
    }

    // Format messages for Claude API
    const formattedMessages = messages.map(
      (msg: { role: string; content: string }) => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      })
    )

    // Create streaming response
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const response = await anthropic.messages.create({
            model: "claude-sonnet-4-20250514",
            max_tokens: 1024,
            system: AI_DOCTOR_SYSTEM_PROMPT,
            messages: formattedMessages,
            stream: true,
          })

          let fullResponse = ""

          for await (const event of response) {
            if (
              event.type === "content_block_delta" &&
              event.delta.type === "text_delta"
            ) {
              const text = event.delta.text
              fullResponse += text
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ text })}\n\n`)
              )
            }
          }

          // Log suggested specialty and urgency (triage session storage can be added once patient profile is set up)
          if (session?.user) {
            const suggestedSpecialty = extractSpecialty(fullResponse)
            const urgencyLevel = extractUrgency(fullResponse)
            console.log("Triage info:", { suggestedSpecialty, urgencyLevel, sessionId })
          }

          controller.enqueue(encoder.encode("data: [DONE]\n\n"))
          controller.close()
        } catch (error) {
          console.error("Streaming error:", error)
          controller.error(error)
        }
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    })
  } catch (error) {
    console.error("Chat API error:", error)
    return new Response(JSON.stringify({ error: "Failed to process chat" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}

function extractSpecialty(response: string): string | null {
  const specialties = [
    "cardiologist",
    "dermatologist",
    "pediatrician",
    "gynecologist",
    "obstetrician",
    "gastroenterologist",
    "ophthalmologist",
    "psychiatrist",
    "psychologist",
    "orthopedic",
    "neurologist",
    "urologist",
    "dentist",
    "general practitioner",
    "gp",
  ]

  const lowerResponse = response.toLowerCase()
  for (const specialty of specialties) {
    if (lowerResponse.includes(specialty)) {
      return specialty
    }
  }
  return null
}

function extractUrgency(response: string): string {
  const lowerResponse = response.toLowerCase()

  if (
    lowerResponse.includes("emergency") ||
    lowerResponse.includes("immediately") ||
    lowerResponse.includes("urgent") ||
    lowerResponse.includes("right away") ||
    lowerResponse.includes("112")
  ) {
    return "EMERGENCY"
  }

  if (
    lowerResponse.includes("soon as possible") ||
    lowerResponse.includes("within 24") ||
    lowerResponse.includes("today")
  ) {
    return "URGENT"
  }

  if (
    lowerResponse.includes("routine") ||
    lowerResponse.includes("when convenient") ||
    lowerResponse.includes("schedule an appointment")
  ) {
    return "ROUTINE"
  }

  return "ROUTINE"
}
