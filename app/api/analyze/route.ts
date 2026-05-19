import axios from "axios";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const llama_cpp_hostname = process.env.LLAMA_CPP_HOSTNAME;
    
    const { imageBase64, allergens } = await req.json();

    if (!imageBase64) {
      return NextResponse.json(
        { error: "Gambar tidak ditemukan" },
        { status: 400 }
      );
    }

    const allergenList = (allergens && allergens.length > 0) ? allergens.join(", ") : "kacang, susu, makanan laut, kedelai, gandum, telur";

    const prompt = `Anda adalah seorang ahli keamanan pangan. Analisis gambar menu/makanan ini dan identifikasi makanan yang berpotensi mengandung alergen berikut: ${allergenList}.

Kembalikan data dalam format JSON dengan struktur:
{
  "result": [
    {
      "name": "nama makanan atau menu",
      "riskLevel": "red" | "yellow" | "green",
      "reason": "alasan singkat mengapa level risiko tersebut diberikan, dalam bahasa Indonesia",
      "detectedAllergens": ["array alergen dari daftar yang mungkin ada, kosongkan jika green"]
    }
  ],
  "medications": [
    {
      "name": "nama obat anti alergi (misal CTM, Cetirizine, dll)",
      "description": "deskripsi singkat kegunaan obat",
      "searchQuery": "kata kunci pencarian obat di google shopping"
    }
  ]
}
Sertakan maksimal 3 saran "medications" obat-obatan anti alergi umum jika ada makanan berisiko (red/yellow). Jika semuanya green, kosongkan array "medications".

Hanya kembalikan objek JSON tanpa format atau markdown tambahan.`;

    const match = imageBase64.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    const mimeType = match ? match[1] : "image/jpeg";
    // For OpenAI format, we can use the full data URI
    const dataUri = match ? imageBase64 : `data:image/jpeg;base64,${imageBase64}`;

    const response = await axios.post(
      `${llama_cpp_hostname}/v1/chat/completions`,
      {
        model: "llava", // Llama.cpp vision compatible
        response_format: { type: "json_object" },
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: dataUri } }
            ]
          }
        ]
      },
      {
        headers: {
          "Content-Type": "application/json",
        }
      }
    );

    const text = response.data?.choices?.[0]?.message?.content;
    if (!text) {
      throw new Error("Tidak ada respon dari AI");
    }

    // Try to sanitize text in case it contains markdown code blocks
    const sanitizedText = text.replace(/```json/g, '').replace(/```/g, '').trim();

    return NextResponse.json(JSON.parse(sanitizedText));
  } catch (error: any) {
    console.error("AI Analysis Error:", error.response?.data || error);
    return NextResponse.json(
      { error: "Gagal menganalisis gambar. Silakan coba lagi. " + (error.response?.data?.error?.message || error.message || "") },
      { status: 500 }
    );
  }
}
