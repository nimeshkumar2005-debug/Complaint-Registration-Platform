document.addEventListener('DOMContentLoaded', () => {

    // Check which page we are on
    const isHomePage = document.getElementById('complaints-container') !== null;
    const isAddPage = document.getElementById('complaint-form') !== null;

    if (isHomePage) {
        renderComplaints();
    }

    if (isAddPage) {
        const form = document.getElementById('complaint-form');
        form.addEventListener('submit', handleAddComplaint);
    }
});

// Get complaints from local storage
function getComplaints() {
    const complaints = localStorage.getItem('complaints');
    return complaints ? JSON.parse(complaints) : [];
}

// AI integration variables
let isQuestionGenerated = false;
let currentAIQuestion = "";

// Replace placeholder with your actual Gemini API key
const GEMINI_API_KEY = "AIzaSyALIZ2bWauclPjLfYL49tf-90yopXWkl4A";

async function generateAIQuestion(complaintText) {
    const prompt = `You are a helpful AI assistant for a complaint registration platform. Based on the following complaint description, generate ONE specific, relevant follow-up question to ask the user to get more helpful details about the issue. Keep the question brief and focused.\n\nComplaint: "${complaintText}"\n\nQuestion:`;

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });

        if (!response.ok) throw new Error('API request failed');

        const data = await response.json();
        return data.candidates[0].content.parts[0].text.trim();
    } catch (error) {
        console.error("Error generating AI question:", error);
        return "Could you please provide any additional details that might help us resolve this issue faster?"; // Fallback
    }
}

// Handle form submission
async function handleAddComplaint(e) {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const city = document.getElementById('city').value.trim();
    const mobile = document.getElementById('mobile').value.trim();
    const complaintText = document.getElementById('complaint').value.trim();
    const btn = document.getElementById('main-submit-btn');

    if (!name || !city || !mobile || !complaintText) {
        alert("Please fill in all standard fields.");
        return;
    }

    if (!isQuestionGenerated) {
        // Phase 1: Generate AI Question
        btn.textContent = "Generating Question...";
        btn.disabled = true;
        document.getElementById('ai-section').style.display = 'block';

        currentAIQuestion = await generateAIQuestion(complaintText);

        document.getElementById('ai-question-text').textContent = currentAIQuestion;
        document.getElementById('ai-answer-group').style.display = 'block';

        btn.textContent = "Submit Final Complaint";
        btn.disabled = false;
        isQuestionGenerated = true;
    } else {
        // Phase 2: Final Submit
        const aiAnswer = document.getElementById('ai-answer').value.trim();

        if (!aiAnswer) {
            alert("Please provide an answer to the AI follow-up question.");
            return;
        }

        const newComplaint = {
            id: Date.now().toString(),
            name,
            city,
            mobile,
            complaint: complaintText,
            aiQuestion: currentAIQuestion,
            aiAnswer: aiAnswer,
            date: new Date().toLocaleDateString()
        };

        const complaints = getComplaints();
        complaints.push(newComplaint);
        localStorage.setItem('complaints', JSON.stringify(complaints));

        // Reset form
        e.target.reset();

        // Redirect or show success
        alert('Complaint submitted successfully!');
        window.location.href = 'index.html';
    }
}

// Render complaints on homepage
function renderComplaints() {
    const container = document.getElementById('complaints-container');
    const complaints = getComplaints();

    if (complaints.length === 0) {
        container.innerHTML = `
            <div class="no-complaints">
                No complaints registered yet. <a href="add-complaint.html" style="color: var(--primary-color);">Add one now</a>.
            </div>
        `;
        return;
    }

    // Reverse to show newest first
    const html = complaints.reverse().map(c => `
        <div class="complaint-card">
            <div class="complaint-header">
                <span class="complaint-name">${escapeHTML(c.name)}</span>
                <span class="complaint-city">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                    ${escapeHTML(c.city)}
                </span>
            </div>
            <div class="complaint-phone">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; margin-right: 4px;"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                ${escapeHTML(c.mobile)} &bull; ${c.date}
            </div>
            <div class="complaint-text">
                ${escapeHTML(c.complaint)}
            </div>
            ${c.aiQuestion ? `
            <div class="complaint-ai-qa" style="margin-top: 15px; padding: 12px; background-color: #f8fafc; border-radius: 6px; border-left: 3px solid var(--primary-color);">
                <div style="margin-bottom: 8px;">
                    <strong style="color: var(--primary-color); font-size: 0.9em;">AI Question:</strong>
                    <div style="font-size: 0.95em; color: #334155; margin-top: 2px;">${escapeHTML(c.aiQuestion)}</div>
                </div>
                <div>
                    <strong style="color: var(--secondary-color); font-size: 0.9em;">User Answer:</strong>
                    <div style="font-size: 0.95em; color: #334155; margin-top: 2px;">${escapeHTML(c.aiAnswer)}</div>
                </div>
            </div>
            ` : ''}
        </div>
    `).join('');

    container.innerHTML = html;
}

// Simple HTML escaper to prevent XSS
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g,
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
