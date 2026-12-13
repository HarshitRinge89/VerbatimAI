export async function generateSummary(transcript) {
    const response = await fetch("http://localhost:5000/api/summarize", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ transcript })
    });

    const responseText = await response.text();

    console.log("Backend status:", response.status);
    console.log("Backend response:", responseText);

    let data;

    try {
        data = JSON.parse(responseText);
    } catch {
        throw new Error("Backend returned HTML instead of JSON. Check Flask terminal.");
    }

    if (!response.ok) {
        throw new Error(data.error || "Summarization failed");
    }

    return data.summary;
}