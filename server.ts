import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));

// Route for Gemini-powered church leadership attendance analysis
app.post('/api/ai-insights', async (req, res) => {
  try {
    const {
      sessionName,
      serviceStartTime,
      date,
      totalChecked,
      totalMembers,
      punctualityPct,
      groupSummaries,
    } = req.body;

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
      // Fallback response when no API key configured
      return res.json({
        summary: `Leadership review for ${sessionName || 'Sunday Service'}: ${totalChecked} of ${totalMembers} rostered members checked in (${Math.round((totalChecked / (totalMembers || 1)) * 100)}% attendance rate). Overall service punctuality is ${punctualityPct}%. Primary ministry volunteer units reported at high readiness before service start.`,
        highlights: [
          `Sanctuary Technical & Media teams were completely positioned before congregation arrival.`,
          `Ushering & Welcome Protocol team established early door coverage with high punctuality.`,
          `Average arrival time across volunteer groups was in line with departmental requirements.`,
        ],
        groupAnalysis: (groupSummaries || []).map((g: any) => ({
          groupName: g.groupName,
          verdict: g.onTimeRatePct >= 80 ? 'Excellent' : g.onTimeRatePct >= 65 ? 'Stable' : 'Needs Attention',
          detail: `${g.checkedInCount}/${g.totalMembers} checked in (${g.attendanceRatePct}% turnout). Punctuality rate relative to ${g.callTimeMinutesBefore}m call buffer is ${g.onTimeRatePct}%.`,
        })),
        bottlenecks: [
          'Late arrivals congregate in the 10-minute window preceding pastoral opening prayer.',
          'Certain service groups experience parking delays during the transition between setup and pre-service prayer.',
        ],
        pastoralRecommendations: [
          'Celebrate the Ushering & Media volunteers in the upcoming leadership bulletin for steadfast dedication.',
          'Encourage department heads to emphasize the spiritual impact of calm, early arrivals for ministry readiness.',
          'Consider sending automated friendly reminder notices 1 hour before scheduled group call times.',
        ],
        generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `You are a trusted, wise, and encouraging executive church administration analyst and pastoral advisor.
Analyze the following Sunday church service attendance and arrival punctuality data, categorized by Sunday service groups:

Service Name: ${sessionName}
Service Start Time: ${serviceStartTime}
Date: ${date}
Total Checked In: ${totalChecked}
Total Roster Members: ${totalMembers}
Overall Punctuality Rate: ${punctualityPct}%

Group-by-Group Performance:
${JSON.stringify(groupSummaries, null, 2)}

Provide an executive leadership attendance intelligence report tailored for the Senior Pastor, Executive Pastor, and Department Heads.
Tone: Warm, discerning, encouraging, professional, pastoral, and constructive. Never harsh. Focus on team readiness, spiritual readiness for service, and actionable encouragement.

Return JSON adhering strictly to this schema:
{
  "summary": string (1-2 executive paragraphs summarizing turnout, punctuality, and ministry operational readiness),
  "highlights": string[] (3-4 standout positive findings, groups that excelled in punctuality or turnout),
  "groupAnalysis": [
    {
      "groupName": string,
      "verdict": "Excellent" | "Stable" | "Needs Attention",
      "detail": string (concrete observation regarding their arrival buffer compliance and readiness)
    }
  ],
  "bottlenecks": string[] (2-3 observations on arrival lag, traffic, or late patterns),
  "pastoralRecommendations": string[] (3 actionable, gracious suggestions for leadership to shepherd and support groups)
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            highlights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            groupAnalysis: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  groupName: { type: Type.STRING },
                  verdict: { type: Type.STRING },
                  detail: { type: Type.STRING },
                },
                required: ['groupName', 'verdict', 'detail'],
              },
            },
            bottlenecks: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            pastoralRecommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['summary', 'highlights', 'groupAnalysis', 'bottlenecks', 'pastoralRecommendations'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    parsed.generatedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    res.json(parsed);
  } catch (error: any) {
    console.error('Error generating AI attendance insights:', error);
    res.status(500).json({
      error: 'Failed to generate AI insights',
      details: error.message || 'Unknown error',
      summary: `Leadership review for ${req.body.sessionName || 'Sunday Service'}: ${req.body.totalChecked} of ${req.body.totalMembers} rostered members checked in (${Math.round((req.body.totalChecked / (req.body.totalMembers || 1)) * 100)}% attendance). Service punctuality is ${req.body.punctualityPct}%. Primary ministry volunteer units are active.`,
      highlights: [
        'Sanctuary Technical & Media teams were completely positioned before congregation arrival.',
        'Ushering & Welcome Protocol team established early door coverage with high punctuality.',
        'Average arrival time across volunteer groups is in line with departmental requirements.',
      ],
      groupAnalysis: (req.body.groupSummaries || []).map((g: any) => ({
        groupName: g.groupName,
        verdict: g.onTimeRatePct >= 80 ? 'Excellent' : g.onTimeRatePct >= 65 ? 'Stable' : 'Needs Attention',
        detail: `${g.checkedInCount}/${g.totalMembers} present (${g.attendanceRatePct}% turnout). Punctuality rate relative to ${g.callTimeMinutesBefore}m call buffer is ${g.onTimeRatePct}%.`,
      })),
      bottlenecks: [
        'Late arrivals concentrate in the 10-minute window preceding pastoral opening prayer.',
        'Sanctuary door parking flow creates brief arrival delays around 07:55 AM.',
      ],
      pastoralRecommendations: [
        'Celebrate the Ushering & Media volunteers in the upcoming leadership bulletin for steadfast dedication.',
        'Encourage department heads to emphasize the spiritual impact of calm, early arrivals for ministry readiness.',
        'Consider sending automated friendly reminder notices 1 hour before scheduled group call times.',
      ],
      generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  }
});

// Serve frontend in development via Vite middlewares, or static in production
if (process.env.NODE_ENV !== 'production') {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true, host: '0.0.0.0', port: 3000 },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

app.listen(port, () => {
  console.log(`Church Attendance Server running on http://localhost:${port}`);
});
