function getAssistantConfig() {
  return {
    assistantName: process.env.ASSISTANT_NAME || "Medha AI",
    collegeName: process.env.COLLEGE_NAME || "RGUKT RK Valley",
    contactEmail: process.env.CONTACT_EMAIL || "admissions@example.com"
  };
}

function getActiveProvider() {
  const configuredProvider = (process.env.AI_PROVIDER || "openai").toLowerCase();
  if (!["openai", "demo"].includes(configuredProvider)) {
    throw new Error("AI_PROVIDER must be either openai or demo.");
  }
  return configuredProvider === "openai" && process.env.OPENAI_API_KEY ? "openai" : "demo";
}

module.exports = { getAssistantConfig, getActiveProvider };
