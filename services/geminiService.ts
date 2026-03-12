
import { GoogleGenAI } from "@google/genai";
import { Vehicle, MaintenanceLog, FuelLog } from "../types";

export const analyzeFleet = async (
  vehicles: Vehicle[],
  maintenance: MaintenanceLog[],
  fuel: FuelLog[]
) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const prompt = `
    Actúa como el CEO (Director Ejecutivo) de una empresa con una visión estratégica de alto nivel. 
    Analiza los siguientes datos operativos de la flota y proporciona un informe directivo crítico en español.
    
    Contexto de Flota:
    Vehículos: ${JSON.stringify(vehicles)}
    Historial de Mantenimiento: ${JSON.stringify(maintenance)}
    Registros de Combustible: ${JSON.stringify(fuel)}
    
    Tu respuesta debe incluir:
    1. Resumen de Salud Financiera: Análisis de gastos actuales vs proyecciones.
    2. Eficiencia Operativa: Qué vehículos están rindiendo y cuáles son un lastre financiero.
    3. 3 Directrices Estratégicas: Acciones inmediatas para maximizar el ROI (Retorno de Inversión) y reducir costos operativos.
    4. Visión de Futuro: Recomendación sobre renovación de flota o cambios tecnológicos.

    Mantén un tono profesional, autoritario y visionario. No uses más de 300 palabras.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini analysis error:", error);
    return "No se pudo realizar el análisis estratégico en este momento. Por favor, intente más tarde.";
  }
};
