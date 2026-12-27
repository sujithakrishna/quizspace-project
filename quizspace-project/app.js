const $ = (id) => document.getElementById(id);

const state = {
    questions: [],
    attemptQuestions: [],
    timer: null,
    secondsLeft: 0,
    lastResult: null
};

const defaultQuestion = () => ({
    id: crypto.randomUUID(),
    text: "Untitled question",
    type: "multiple",
    points: 1,
    required: true,
    options: [
        { text: "Option 1", correct: true },
        { text: "Option 2", correct: false }
    ]
});

const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[character]));

const toast = (message) => {
    $("toastMessage").textContent = message;
    bootstrap.Toast.getOrCreateInstance($("appToast")).show();
};


function show(view) {
    ["builderView", "takeView", "resultView", "shareView"].forEach((id) => {
        $(id).classList.toggle("d-none", id !== view);
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


function saveDraft() {
    localStorage.setItem(
        "quizspace-draft",
        JSON.stringify(collectQuiz())
    );
}

function collectQuiz() {
    return {
        title: $("quizTitle").value.trim() || "Untitled quiz",
        description: $("quizDescription").value.trim(),

        timeLimit: Math.max(
            0,
            Number($("timeLimit").value) || 0
        ),

        passingScore: Math.min(
            100,
            Math.max(0, Number($("passingScore").value) || 0)
        ),

        shuffle: $("shuffleQuestions").checked,
        showAnswers: $("showAnswers").checked,
        collectName: $("collectName").checked,

        questions: state.questions
    };
}

function loadDraft() {
    try {
        const quiz = JSON.parse(
            localStorage.getItem("quizspace-draft")
        );

        if (quiz) {
            $("quizTitle").value = quiz.title;
            $("quizDescription").value = quiz.description || "";
            $("timeLimit").value = quiz.timeLimit || 0;
            $("passingScore").value = quiz.passingScore ?? 40;

            $("shuffleQuestions").checked = !!quiz.shuffle;
            $("showAnswers").checked = quiz.showAnswers !== false;
            $("collectName").checked = quiz.collectName !== false;

            state.questions = Array.isArray(quiz.questions)
                ? quiz.questions
                : [];
        }
    } catch (error) {
        state.questions = [];
    }

    if (!state.questions.length) {
        state.questions = [defaultQuestion()];
    }

    renderQuestions();
}


function renderQuestions() {

    $("questionsList").innerHTML = state.questions.map(
        (question, index) => `

        <article class="question-card" data-id="${question.id}">

            <div class="question-top"></div>

            <div class="question-body">

                <div class="question-head">

                    <div class="question-index">
                        ${index + 1}
                    </div>

                    <input
                        class="form-control question-text"
                        data-field="text"
                        value="${escapeHTML(question.text)}"
                        aria-label="Question ${index + 1}"
                    >

                    <div class="question-tools">

                        <button
                            class="icon-btn"
                            data-action="duplicate"
                            title="Duplicate"
                        >
                            <i class="bi bi-copy"></i>
                        </button>

                        <button
                            class="icon-btn"
                            data-action="delete"
                            title="Delete"
                        >
                            <i class="bi bi-trash"></i>
                        </button>

                    </div>

                </div>

                <div class="row g-2 mt-3 align-items-end">

                    <div class="col-sm-7">

                        <label class="form-label tiny fw-semibold">
                            Question type
                        </label>

                        <select
                            class="form-select form-select-sm"
                            data-field="type"
                        >

                            <option
                                value="multiple"
                                ${question.type === "multiple" ? "selected" : ""}
                            >
                                Multiple choice
                            </option>

                            <option
                                value="checkbox"
                                ${question.type === "checkbox" ? "selected" : ""}
                            >
                                Checkboxes
                            </option>

                            <option
                                value="short"
                                ${question.type === "short" ? "selected" : ""}
                            >
                                Short answer
                            </option>

                        </select>

                    </div>

                    <div class="col-sm-5">

                        <label class="form-label tiny fw-semibold">
                            Points
                        </label>

                        <input
                            class="form-control form-control-sm"
                            data-field="points"
                            type="number"
                            min="0"
                            value="${Number(question.points) || 0}"
                        >

                    </div>

                </div>

                <div class="options-area mt-3 ${question.type === "short" ? "d-none" : ""}">

                    ${(question.options || []).map(
                        (option, optionIndex) => `

                        <div class="option-row">

                            <input
                                class="correct-radio"
                                type="${question.type === "checkbox" ? "checkbox" : "radio"}"
                                name="correct-${question.id}"
                                data-correct="${optionIndex}"
                                ${option.correct ? "checked" : ""}
                                aria-label="Mark option ${optionIndex + 1} correct"
                            >

                            <input
                                class="form-control form-control-sm"
                                data-option="${optionIndex}"
                                value="${escapeHTML(option.text)}"
                                placeholder="Option ${optionIndex + 1}"
                            >

                            <button
                                class="icon-btn remove-option"
                                data-remove-option="${optionIndex}"
                                title="Remove option"
                            >
                                <i class="bi bi-x-lg"></i>
                            </button>

                            ${
                                option.correct
                                    ? '<span class="correct-label">Answer</span>'
                                    : ""
                            }

                        </div>

                    `).join("")}

                </div>

                <div class="${question.type === "short" ? "" : "d-none"} mt-3">

                    <label class="form-label tiny fw-semibold">
                        Expected answer (exact match)
                    </label>

                    <input
                        class="form-control form-control-sm"
                        data-field="answer"
                        value="${escapeHTML(question.answer || "")}"
                        placeholder="Enter the accepted answer"
                    >

                </div>

                <div class="d-flex align-items-center gap-2 mt-2 ${question.type === "short" ? "d-none" : ""}">

                    <button
                        class="btn btn-link btn-sm text-decoration-none px-0"
                        data-action="add-option"
                    >
                        <i class="bi bi-plus-lg me-1"></i>
                        Add option
                    </button>

                    <span class="tiny text-secondary">
                        Select the correct answer(s)
                    </span>

                </div>

                <div class="question-footer">

                    <div class="form-check">

                        <input
                            class="form-check-input"
                            type="checkbox"
                            data-field="required"
                            ${question.required ? "checked" : ""}
                        >

                        <label class="form-check-label small">
                            Required
                        </label>

                    </div>

                    <span class="tiny text-secondary">
                        Question ${index + 1}
                    </span>

                </div>

            </div>

        </article>

    `).join("");

    $("questionCount").textContent = `(${state.questions.length})`;

    $("totalQuestions").textContent = state.questions.length;

    $("totalPoints").textContent = state.questions.reduce(
        (total, question) =>
            total + (Number(question.points) || 0),
        0
    );

    saveDraft();
}


function addQuestion() {
    state.questions.push(defaultQuestion());
    renderQuestions();
}

$("addQuestionBtn").onclick = addQuestion;

$("addQuestionBottom").onclick = addQuestion;


$("questionsList").addEventListener("input", (event) => {

    const card = event.target.closest(".question-card");

    if (!card) return;

    const question = state.questions.find(
        (item) => item.id === card.dataset.id
    );

    if (!question) return;

    if (event.target.dataset.field === "text") {
        question.text = event.target.value;
    }

    if (event.target.dataset.field === "points") {
        question.points = Math.max(
            0,
            Number(event.target.value) || 0
        );
    }

    if (event.target.dataset.option !== undefined) {

        question.options[
            Number(event.target.dataset.option)
        ].text = event.target.value;

    }

    if (event.target.dataset.field === "required") {
        question.required = event.target.checked;
    }

    if (event.target.dataset.field === "answer") {
        question.answer = event.target.value;
    }

    saveDraft();

    $("totalPoints").textContent = state.questions.reduce(
        (total, item) =>
            total + (Number(item.points) || 0),
        0
    );

});


$("questionsList").addEventListener("change", (event) => {

    const card = event.target.closest(".question-card");

    if (!card) return;

    const question = state.questions.find(
        (item) => item.id === card.dataset.id
    );

    if (!question) return;

    if (event.target.dataset.field === "type") {

        question.type = event.target.value;

        if (question.type === "short") {

            question.options = [];

        } else if (!question.options.length) {

            question.options = [
                { text: "Option 1", correct: true },
                { text: "Option 2", correct: false }
            ];

        }

        renderQuestions();
        return;
    }

    if (event.target.dataset.correct !== undefined) {

        const optionIndex = Number(
            event.target.dataset.correct
        );

        if (question.type === "multiple") {

            question.options.forEach((option, index) => {
                option.correct = index === optionIndex;
            });

        } else {

            question.options[optionIndex].correct =
                event.target.checked;

        }

        renderQuestions();
    }

    if (event.target.dataset.field === "required") {

        question.required = event.target.checked;

        saveDraft();
    }

});

$("questionsList").addEventListener("click", (event) => {

    const card = event.target.closest(".question-card");

    if (!card) return;

    const question = state.questions.find(
        (item) => item.id === card.dataset.id
    );

    if (!question) return;

    const action = event.target.closest("[data-action]")?.dataset.action;


    if (action === "delete") {

        if (state.questions.length === 1) {

            toast("A quiz must have at least one question.");
            return;

        }

        state.questions = state.questions.filter(
            (item) => item.id !== question.id
        );

        renderQuestions();
    }


    if (action === "duplicate") {

        const copy = JSON.parse(
            JSON.stringify(question)
        );

        copy.id = crypto.randomUUID();

        state.questions.splice(
            state.questions.indexOf(question) + 1,
            0,
            copy
        );

        renderQuestions();
    }

    if (action === "add-option") {

        question.options.push({
            text: `Option ${question.options.length + 1}`,
            correct: false
        });

        renderQuestions();
    }

    const removeButton = event.target.closest("[data-remove-option]");

    if (removeButton) {

        if (question.options.length <= 2) {

            toast("Keep at least two options.");
            return;

        }

        question.options.splice(
            Number(removeButton.dataset.removeOption),
            1
        );

        renderQuestions();
    }

});


[
    "quizTitle",
    "quizDescription",
    "timeLimit",
    "passingScore",
    "shuffleQuestions",
    "showAnswers",
    "collectName"
].forEach((id) => {

    $(id).addEventListener("input", saveDraft);

});

$("resetBtn").onclick = () => {

    if (!confirm("Clear this quiz and start again?")) {
        return;
    }

    localStorage.removeItem("quizspace-draft");

    $("quizTitle").value = "Untitled quiz";
    $("quizDescription").value = "";
    $("timeLimit").value = 0;
    $("passingScore").value = 40;

    $("shuffleQuestions").checked = false;
    $("showAnswers").checked = true;
    $("collectName").checked = true;

    state.questions = [defaultQuestion()];

    renderQuestions();
};


function validateQuiz(quiz) {

    if (!quiz.questions.length) {
        return "Add at least one question.";
    }

    for (let index = 0; index < quiz.questions.length; index++) {

        const question = quiz.questions[index];

        if (!question.text.trim()) {
            return `Enter text for question ${index + 1}.`;
        }

        if (
            question.type !== "short" &&
            !question.options.some((option) => option.correct)
        ) {
            return `Select at least one correct answer for question ${index + 1}.`;
        }

        if (
            question.type !== "short" &&
            question.options.filter(
                (option) => option.text.trim()
            ).length < 2
        ) {
            return `Question ${index + 1} needs at least two options.`;
        }

    }

    return "";
}


function publish() {

    const quiz = collectQuiz();

    const error = validateQuiz(quiz);

    if (error) {
        alert(error);
        return;
    }

    localStorage.setItem(
        "quizspace-published",
        JSON.stringify(quiz)
    );

    $("shareLink").value =
        location.href.split("#")[0] + "#take";

    show("shareView");
}

$("publishBtn").onclick = publish;


$("previewTop").onclick = () => {

    const quiz = collectQuiz();

    const error = validateQuiz(quiz);

    if (error) {
        alert(error);
        return;
    }

    startQuiz(quiz, true);
};


$("closeShare").onclick = () => show("builderView");

$("copyLink").onclick = async () => {

    try {

        await navigator.clipboard.writeText(
            $("shareLink").value
        );

        toast("Link copied.");

    } catch (error) {

        $("shareLink").select();

        document.execCommand("copy");

        toast("Link copied.");

    }

};

$("openQuiz").onclick = () => {

    startQuiz(
        JSON.parse(
            localStorage.getItem("quizspace-published")
        ),
        false
    );

};

function shuffle(array) {

    return array
        .map((value) => [Math.random(), value])
        .sort((a, b) => a[0] - b[0])
        .map((item) => item[1]);

}


function startQuiz(quiz, preview) {

    state.currentQuiz = quiz;
    state.preview = preview;

    state.attemptQuestions = (
        quiz.shuffle
            ? shuffle(quiz.questions)
            : quiz.questions
    ).map((question) => ({

        ...question,

        options: question.options?.map(
            (option) => ({ ...option })
        )

    }));

    $("takeTitle").textContent = quiz.title;

    $("takeDescription").textContent = quiz.description;

    $("learnerNameCard").classList.toggle(
        "d-none",
        !quiz.collectName
    );

    $("learnerName").value = "";

    $("takeQuestions").innerHTML =
        state.attemptQuestions.map((question, index) => `

        <div class="question-card">

            <div class="question-body">

                <div class="d-flex justify-content-between gap-2 mb-3">

                    <strong>
                        ${index + 1}. ${escapeHTML(question.text)}
                    </strong>

                    <span class="badge badge-points">
                        ${Number(question.points) || 0} pt
                    </span>

                </div>

                ${
                    question.type === "short"

                        ? `
                            <input
                                class="form-control"
                                data-answer="${index}"
                                placeholder="Your answer"
                            >
                        `

                        : (question.options || []).map(
                            (option, optionIndex) => `

                            <label class="d-flex align-items-center gap-2 py-2">

                                <input
                                    class="form-check-input mt-0"
                                    type="${question.type === "checkbox" ? "checkbox" : "radio"}"
                                    name="answer-${index}"
                                    value="${optionIndex}"
                                    data-answer="${index}"
                                >

                                <span>
                                    ${escapeHTML(option.text)}
                                </span>

                            </label>

                        `).join("")
                }

            </div>

        </div>

    `).join("");

    $("progressText").textContent =
        `${state.attemptQuestions.length} questions`;

    show("takeView");

    clearInterval(state.timer);

    if (quiz.timeLimit > 0) {

        state.secondsLeft = quiz.timeLimit * 60;

        updateTimer();

        state.timer = setInterval(() => {

            state.secondsLeft--;

            updateTimer();

            if (state.secondsLeft <= 0) {

                clearInterval(state.timer);

                submitAttempt(true);

            }

        }, 1000);

    } else {

        $("attemptTimer").textContent = "No time limit";

    }

}


function updateTimer() {

    const minutes = Math.floor(
        state.secondsLeft / 60
    );

    const seconds = state.secondsLeft % 60;

    $("attemptTimer").textContent =
        `${minutes}:${String(seconds).padStart(2, "0")} remaining`;

    if (state.secondsLeft <= 60) {
        $("attemptTimer").classList.add("text-bg-danger");
    }

}

$("submitQuiz").onclick = () => submitAttempt(false);

function submitAttempt(auto) {

    const quiz = state.currentQuiz;

    if (
        quiz.collectName &&
        !$("learnerName").value.trim() &&
        !auto
    ) {

        alert("Please enter your name before submitting.");

        $("learnerName").focus();

        return;

    }


    const answers = state.attemptQuestions.map(
        (question, index) => {

            if (question.type === "short") {

                return (
                    $("takeQuestions")
                        .querySelector(`[data-answer="${index}"]`)
                        ?.value.trim() || ""
                );

            }

            return [
                ...$("takeQuestions").querySelectorAll(
                    `[data-answer="${index}"]:checked`
                )
            ].map(
                (element) => Number(element.value)
            );

        }
    );

  
    for (
        let index = 0;
        index < state.attemptQuestions.length;
        index++
    ) {

        const question = state.attemptQuestions[index];

        const answer = answers[index];

        if (
            question.required &&
            (
                !answer ||
                (Array.isArray(answer) && !answer.length)
            ) &&
            !auto
        ) {

            alert(`Please answer question ${index + 1}.`);

            return;

        }

    }

    clearInterval(state.timer);

    let earned = 0;
    let total = 0;
    let correct = 0;

    // Calculate marks
    const details = state.attemptQuestions.map(
        (question, index) => {

            const points = Number(question.points) || 0;

            total += points;

            let isCorrect = false;

            if (question.type === "short") {

                const expected = (
                    question.answer || ""
                ).trim().toLowerCase();

                isCorrect =
                    !!expected &&
                    String(answers[index]).toLowerCase() === expected;

            } else {

                const correctOptions = question.options
                    .map((option, optionIndex) =>
                        option.correct ? optionIndex : null
                    )
                    .filter((value) => value !== null);

                const givenOptions = answers[index] || [];

                isCorrect =
                    correctOptions.length === givenOptions.length &&
                    correctOptions.every(
                        (value) => givenOptions.includes(value)
                    );

            }

            if (isCorrect) {

                earned += points;
                correct++;

            }

            return {
                question,
                answer: answers[index],
                correct: isCorrect
            };

        }
    );

    const percent = total
        ? Math.round((earned / total) * 100)
        : 0;

    state.lastResult = {
        earned,
        total,
        percent,
        correct,
        details,
        name: $("learnerName").value.trim()
    };

    showResult(quiz, state.lastResult);

}


function showResult(quiz, result) {

    $("resultHeading").textContent = result.name
        ? `Well done, ${result.name}!`
        : "Your result";

    $("resultMessage").textContent =
        result.percent >= quiz.passingScore

            ? "You passed this quiz. Keep up the great work!"

            : "You did not reach the passing score. Review your answers and try again.";

    $("scoreNumber").textContent =
        result.percent + "%";

    $("scoreBar").style.width =
        result.percent + "%";

    $("correctCount").textContent =
        result.correct;

    $("pointsCount").textContent =
        `${result.earned}/${result.total}`;

    $("answerReview").innerHTML = quiz.showAnswers

        ? result.details.map((detail, index) => `

            <div class="review-item ${detail.correct ? "review-correct" : "review-wrong"}">

                <div class="d-flex justify-content-between gap-2">

                    <strong>
                        ${index + 1}. ${escapeHTML(detail.question.text)}
                    </strong>

                    <span class="badge ${detail.correct ? "text-bg-success" : "text-bg-danger"}">

                        ${detail.correct ? "Correct" : "Incorrect"}

                    </span>

                </div>

                <div class="mt-2 small">

                    ${
                        detail.question.type === "short"

                            ? `Your answer: ${escapeHTML(detail.answer || "Not answered")}`

                            : `Your answer: ${escapeHTML(
                                (detail.answer || [])
                                    .map((optionIndex) =>
                                        detail.question.options[optionIndex]?.text
                                    )
                                    .join(", ") || "Not answered"
                            )}`
                    }

                </div>

                <div class="small text-success mt-1">

                    Correct answer:

                    ${
                        detail.question.type === "short"

                            ? escapeHTML(
                                detail.question.answer || "Not configured"
                            )

                            : (detail.question.options || [])
                                .filter((option) => option.correct)
                                .map((option) => escapeHTML(option.text))
                                .join(", ")
                    }

                </div>

            </div>

        `).join("")

        : "";

    show("resultView");

}


$("retryBtn").onclick = () => {

    startQuiz(
        state.currentQuiz,
        state.preview
    );

};

$("editResultBtn").onclick =
$("backToBuilder").onclick = () => {

    clearInterval(state.timer);

    show("builderView");

};


window.addEventListener("beforeunload", saveDraft);

loadDraft();

if (location.hash === "#take") {

    try {

        const quiz = JSON.parse(
            localStorage.getItem("quizspace-published")
        );

        if (quiz) {
            startQuiz(quiz, false);
        }

    } catch (error) {

        // Ignore invalid or missing saved quiz data.

    }

}
