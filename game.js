const $ = id => document.getElementById(id);

const suits = ["♠", "♥", "♦", "♣"];

const ranks = [
    "A", "2", "3", "4", "5", "6",
    "7", "8", "9", "10", "J", "Q", "K"
];

let shoe = [];
let dealer = [];
let playerHands = [];
let extraPlayers = [];
let activeHand = 0;

let runningCount = 0;
let totalCards = 0;
let numberOfDecks = 6;

let balance = 1000;
let hands = 0;
let wins = 0;
let losses = 0;
let pushes = 0;

let playing = false;
let dealing = false;
let dealerHidden = true;

// CONFIGURACIÓN DE PENETRACIÓN

const penetration = document.createElement("select");

penetration.id = "penetration";

[50, 65, 75, 80, 90].forEach(value => {
    const option = document.createElement("option");

    option.value = value;
    option.textContent = value + "%";

    if (value === 75) option.selected = true;

    penetration.appendChild(option);
});

const penetrationLabel = document.createElement("label");

penetrationLabel.textContent = "Penetración: ";
penetrationLabel.appendChild(penetration);

document.querySelector(".settings")
    .appendChild(penetrationLabel);

// VALORES HI-LO

function countValue(card) {
    if (["2", "3", "4", "5", "6"].includes(card.rank)) {
        return 1;
    }

    if (["10", "J", "Q", "K", "A"].includes(card.rank)) {
        return -1;
    }

    return 0;
}

// VALORES BLACKJACK

function cardValue(card) {
    if (card.rank === "A") return 11;

    if (["J", "Q", "K"].includes(card.rank)) {
        return 10;
    }

    return Number(card.rank);
}

function handValue(cards) {
    let total = 0;
    let aces = 0;

    cards.forEach(card => {
        total += cardValue(card);

        if (card.rank === "A") {
            aces++;
        }
    });

    while (total > 21 && aces > 0) {
        total -= 10;
        aces--;
    }

    return total;
}

function isBlackjack(cards) {
    return cards.length === 2 &&
        handValue(cards) === 21;
}

// CREAR Y BARAJAR MAZOS

function newShoe() {
    shoe = [];

    numberOfDecks = Number($("decks").value);

    for (let d = 0; d < numberOfDecks; d++) {
        for (const suit of suits) {
            for (const rank of ranks) {
                shoe.push({ rank, suit });
            }
        }
    }

    // Fisher-Yates shuffle

    for (let i = shoe.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
    }

    totalCards = shoe.length;
    runningCount = 0;

    dealer = [];
    playerHands = [];
    extraPlayers = [];
    activeHand = 0;

    dealerHidden = true;
    playing = false;

    updateScreen();
    message("Nuevo zapato preparado");
}

function penetrationReached() {
    const used = totalCards - shoe.length;
    const percentage = used / totalCards * 100;

    return percentage >= Number(penetration.value);
}


// VELOCIDAD DE REPARTO

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function dealDelay() {
    updateScreen();

    const speed = Number($("deal-speed").value);

    if (speed > 0) {
        await wait(speed);
    }
}

// SACAR CARTAS

function drawCard(visible = true) {
    if (shoe.length === 0) {
        // Anular la ronda si se agotan las cartas.
        for (const hand of playerHands) {
            balance += hand.bet;
        }

        newShoe();
        message("Mazo agotado. Ronda anulada y apuestas devueltas.");

        throw new Error("Mazo agotado");
    }

    const card = shoe.pop();

    if (visible) {
        runningCount += countValue(card);
    }

    return card;
}

function revealDealer() {
    if (dealerHidden && dealer.length > 1) {
        runningCount += countValue(dealer[1]);
        dealerHidden = false;
    }
}

// MOSTRAR MENSAJES

function message(text) {
    $("message").textContent = text;
}

function signed(number) {
    return number > 0 ? "+" + number : String(number);
}

// MOSTRAR CARTAS

function renderCards(cards, container, hideSecond = false) {
    container.innerHTML = "";

    cards.forEach((card, index) => {
        const wrapper = document.createElement("div");

        wrapper.className = "card-container";

        const element = document.createElement("div");

        element.className = "card";

        if (hideSecond && index === 1) {
            element.classList.add("hidden");

            wrapper.appendChild(element);
            container.appendChild(wrapper);

            return;
        }

        if (["♥", "♦"].includes(card.suit)) {
            element.classList.add("red");
        }

        element.innerHTML =
            `<div>${card.rank}</div><div>${card.suit}</div>`;

        wrapper.appendChild(element);

        if ($("show-count").checked) {
            const value = countValue(card);

            const label = document.createElement("div");

            label.className = "count-value";

            label.textContent = signed(value);

            if (value > 0) {
                label.classList.add("positive");
            } else if (value < 0) {
                label.classList.add("negative");
            } else {
                label.classList.add("neutral");
            }

            wrapper.appendChild(label);
        }

        container.appendChild(wrapper);
    });
}

// ACTUALIZAR PANTALLA

function updateScreen() {
    const decksLeft = shoe.length / 52;

    const trueCount = decksLeft > 0
        ? runningCount / decksLeft
        : 0;

    $("running-count").textContent =
        signed(runningCount);

    $("true-count").textContent =
        signed(Number(trueCount.toFixed(2)));

    $("decks-left").textContent =
        decksLeft.toFixed(2);

    $("cards-left").textContent = shoe.length;

    $("count-panel").style.display =
        $("show-count").checked ? "" : "none";

    $("balance").textContent =
        balance.toFixed(2);

    $("hands").textContent = hands;
    $("wins").textContent = wins;
    $("losses").textContent = losses;
    $("pushes").textContent = pushes;

    renderCards(
        dealer,
        $("dealer-cards"),
        dealerHidden
    );

    $("dealer-total").textContent =
        dealer.length === 0
            ? "Total: 0"
            : dealerHidden
                ? "Visible: " + cardValue(dealer[0])
                : "Total: " + handValue(dealer);


let extraContainer = $("extra-player-cards");

if (!extraContainer) {
    extraContainer = document.createElement("div");
    extraContainer.id = "extra-player-cards";

    extraContainer.style.display = "flex";
    extraContainer.style.flexWrap = "wrap";
    extraContainer.style.justifyContent = "center";
    extraContainer.style.gap = "15px";

    $("message").before(extraContainer);
}

extraContainer.innerHTML = "";

extraPlayers.forEach(player => {
    const section = document.createElement("div");

    section.style.padding = "10px";
    section.style.textAlign = "center";
    section.style.background = "#00000022";
    section.style.borderRadius = "10px";

    const title = document.createElement("p");

    title.textContent =
        player.name + " · Total: " + handValue(player.cards);

    section.appendChild(title);

    const cards = document.createElement("div");
    cards.className = "cards";

    renderCards(player.cards, cards);

    section.appendChild(cards);
    extraContainer.appendChild(section);
});

    const playerContainer = $("player-cards");

    playerContainer.innerHTML = "";

    playerHands.forEach((hand, index) => {
        const section = document.createElement("div");

        section.style.padding = "10px";
        section.style.borderRadius = "10px";

        if (playing && index === activeHand) {
            section.style.border = "2px solid #e8c76a";
        }

        const title = document.createElement("p");

        title.textContent =
            `Mano ${index + 1} · Total: ${handValue(hand.cards)}`;

        section.appendChild(title);

        const cardContainer = document.createElement("div");

        cardContainer.className = "cards";

        renderCards(hand.cards, cardContainer);

        section.appendChild(cardContainer);

        if (hand.result) {
            const result = document.createElement("p");
            result.textContent = hand.result;
            section.appendChild(result);
        }

        playerContainer.appendChild(section);
    });

    const current = playerHands[activeHand];

    $("player-total").textContent = current
        ? "Total: " + handValue(current.cards)
        : "Total: 0";

   
$("deal").disabled = playing || dealing;

$("hit").disabled = !playing || dealing;
$("stand").disabled = !playing || dealing;

$("bet").disabled = playing || dealing;
$("decks").disabled = playing || dealing;
$("reset").disabled = playing || dealing;

$("extra-players").disabled = playing || dealing;
$("deal-speed").disabled = playing || dealing;

penetration.disabled = playing || dealing;


    $("double").disabled =
        !playing ||
        dealing ||
        !current ||
        current.cards.length !== 2 ||
        balance < current.bet;

    $("split").disabled =
        !playing ||
        dealing ||
        !current ||
        current.cards.length !== 2 ||
        current.fromSplit ||
        playerHands.length >= 2 ||
        cardValue(current.cards[0]) !==
            cardValue(current.cards[1]) ||
        balance < current.bet;
}

// REPARTIR NUEVA RONDA

async function deal() {
    if (playing) return;

    const bet = Number($("bet").value);

    if (!Number.isFinite(bet) ||
        bet <= 0 ||
        bet > balance) {

        message("Introduce una apuesta válida");
        return;
    }

    if (penetrationReached() || shoe.length < 12 + Number($("extra-players").value) * 6) {
        newShoe();
    }

    balance -= bet;

    dealer = [];

    playerHands = [{
        cards: [],
        bet: bet,
        fromSplit: false,
        result: ""
    }];

    activeHand = 0;
    dealerHidden = true;
    playing = true;

   
const extraCount = Number($("extra-players").value);

extraPlayers = Array.from(
    { length: extraCount },
    (_, index) => ({
        name: "Jugador " + (index + 1),
        cards: []
    })
);


dealing = true;

message("Repartiendo cartas...");
updateScreen();

// Primera ronda de reparto

for (const player of extraPlayers) {
    player.cards.push(drawCard());
    await dealDelay();
}

playerHands[0].cards.push(drawCard());
await dealDelay();

dealer.push(drawCard());
await dealDelay();

// Segunda ronda de reparto

for (const player of extraPlayers) {
    player.cards.push(drawCard());
    await dealDelay();
}

playerHands[0].cards.push(drawCard());
await dealDelay();

dealer.push(drawCard(false));
await dealDelay();

dealing = false;



    const playerBlackjack =
        isBlackjack(playerHands[0].cards);

    const dealerBlackjack =
        isBlackjack(dealer);

    if (playerBlackjack || dealerBlackjack) {
        revealDealer();
        settleRound();
        return;
    }

await playExtraPlayers();

    message("Tu turno");
    updateScreen();
}


// DECISIONES DE JUGADORES AUTOMÁTICOS


async function playExtraPlayers() {
    dealing = true;

    const dealerUp = cardValue(dealer[0]);

    for (const player of extraPlayers) {
        message(player.name + " jugando...");
        updateScreen();

        while (handValue(player.cards) < 21) {
            const total = handValue(player.cards);

            let shouldHit = false;

            if (total <= 11) {
                shouldHit = true;
            } else if (total === 12) {
                shouldHit = dealerUp < 4 || dealerUp > 6;
            } else if (total >= 13 && total <= 16) {
                shouldHit = dealerUp >= 7;
            }

            if (!shouldHit) {
                break;
            }

            player.cards.push(drawCard());

            await dealDelay();
        }
    }

    dealing = false;
    updateScreen();
}


// PEDIR CARTA

function hit() {
    if (!playing) return;

    const hand = playerHands[activeHand];

    hand.cards.push(drawCard());

    const total = handValue(hand.cards);

    if (total >= 21) {
        return nextHand();
    } else {
        updateScreen();
    }
}

// PLANTARSE

function stand() {
    if (!playing) return;

    return nextHand();
}

// DOBLAR APUESTA

function doubleDown() {
    if ($("double").disabled) return;

    const hand = playerHands[activeHand];

    balance -= hand.bet;
    hand.bet *= 2;

    hand.cards.push(drawCard());

    return nextHand();
}

// DIVIDIR CARTAS

function split() {
    if ($("split").disabled) return;

    const original = playerHands[activeHand];

    balance -= original.bet;

    const firstCard = original.cards[0];
    const secondCard = original.cards[1];

    const splitAces = firstCard.rank === "A";

    playerHands = [
        {
            cards: [firstCard, drawCard()],
            bet: original.bet,
            fromSplit: true,
            result: ""
        },
        {
            cards: [secondCard, drawCard()],
            bet: original.bet,
            fromSplit: true,
            result: ""
        }
    ];

    activeHand = 0;

    // Ases divididos: una carta por mano.

    if (splitAces) {
        return dealerTurn();
    }

    if (handValue(playerHands[0].cards) === 21) {
        return nextHand();
    }

    message("Mano 1 de 2");
    updateScreen();
}

// PASAR A LA SIGUIENTE MANO

function nextHand() {
    if (activeHand < playerHands.length - 1) {
        activeHand++;

        if (handValue(playerHands[activeHand].cards) >= 21) {
            return nextHand();
        }

        message(
            "Mano " + (activeHand + 1) +
            " de " + playerHands.length
        );

        updateScreen();
        return;
    }

    return dealerTurn();
}

// TURNO DEL CRUPIER


async function dealerTurn() {
    dealing = true;

    message("Turno del crupier...");
    updateScreen();

    revealDealer();
    await dealDelay();

    const allBust = [...playerHands, ...extraPlayers].every(
        hand => handValue(hand.cards) > 21
    );

    if (!allBust) {
        while (handValue(dealer) < 17) {
            dealer.push(drawCard());
            await dealDelay();
        }
    }

    dealing = false;

    settleRound();
}


// CALCULAR RESULTADOS

function settleRound() {
    const dealerTotal = handValue(dealer);

    const dealerBlackjack = isBlackjack(dealer);

    let roundProfit = 0;

    playerHands.forEach(hand => {
        const total = handValue(hand.cards);

        const natural =
            !hand.fromSplit &&
            isBlackjack(hand.cards);

        hands++;

        if (total > 21) {
            losses++;
            roundProfit -= hand.bet;
            hand.result = "Derrota: te pasaste de 21";

        } else if (natural && dealerBlackjack) {
            pushes++;
            balance += hand.bet;
            hand.result = "Empate";

        } else if (dealerBlackjack) {
            losses++;
            roundProfit -= hand.bet;
            hand.result = "Blackjack del crupier";

        } else if (natural) {
            wins++;
            balance += hand.bet * 2.5;
            roundProfit += hand.bet * 1.5;
            hand.result = "¡Blackjack! Pago 3:2";

        } else if (dealerTotal > 21 || total > dealerTotal) {
            wins++;
            balance += hand.bet * 2;
            roundProfit += hand.bet;
            hand.result = "Victoria";

        } else if (total === dealerTotal) {
            pushes++;
            balance += hand.bet;
            hand.result = "Empate";

        } else {
            losses++;
            roundProfit -= hand.bet;
            hand.result = "Derrota";
        }
    });

    playing = false;
    dealerHidden = false;

    updateScreen();

    message(
        "Resultado de la ronda: $" +
        signed(Number(roundProfit.toFixed(2)))
    );
}

// CONTROLAR ERRORES DE MAZO AGOTADO


function safeAction(action) {
    return async () => {
        if (dealing) return;

        try {
            await action();
        } catch (error) {
            dealing = false;
            updateScreen();

            if (error.message !== "Mazo agotado") {
                console.error(error);
                message("Error: revisa la consola");
            }
        }
    };
}


// CONECTAR BOTONES

$("deal").addEventListener("click", safeAction(deal));

$("hit").addEventListener("click", safeAction(hit));

$("stand").addEventListener("click", safeAction(stand));

$("double").addEventListener("click", safeAction(doubleDown));

$("split").addEventListener("click", safeAction(split));

$("reset").addEventListener("click", newShoe);

$("decks").addEventListener("change", newShoe);

$("show-count").addEventListener("change", updateScreen);

// REINICIAR SALDO Y ESTADÍSTICAS

const resetBalance = document.createElement("button");

resetBalance.textContent = "Reiniciar saldo y estadísticas";

resetBalance.style.width = "100%";
resetBalance.style.marginTop = "15px";

resetBalance.addEventListener("click", () => {
    if (playing) {
        message("Termina la ronda primero");
        return;
    }

    balance = 1000;
    hands = 0;
    wins = 0;
    losses = 0;
    pushes = 0;

    newShoe();
});

document.querySelector(".results")
    .appendChild(resetBalance);

// INICIAR APLICACIÓN

newShoe();

// ENTRENAMIENTO DE CONTEO MENTAL

let countCorrect = 0;
let countWrong = 0;
let lastChecked = "";

$("check-count").addEventListener("click", () => {

    const feedback = $("count-feedback");
    const input = $("user-count");
    const guess = Number(input.value);

    if (dealing) {
        feedback.textContent = "Espera a que termine el reparto.";
        return;
    }

    if ($("show-count").checked) {
        feedback.textContent = "Desactiva Mostrar conteo primero.";
        return;
    }

    if (input.value.trim() === "" || !Number.isInteger(guess)) {
        feedback.textContent = "Introduce un número entero.";
        return;
    }

    if (shoe.length === totalCards) {
        feedback.textContent = "Reparte cartas primero.";
        return;
    }

    const currentCheck = totalCards + ":" +
        shoe.length + ":" + runningCount;

    if (lastChecked === currentCheck) {
        feedback.textContent = "Ya comprobaste este conteo.";
        return;
    }

    lastChecked = currentCheck;

    if (guess === runningCount) {

        countCorrect++;

        feedback.textContent =
            "¡Correcto! Conteo: " + signed(runningCount);

        feedback.style.color = "#70ff9b";

    } else {

        countWrong++;

        feedback.textContent =
            "Incorrecto. El conteo real era " +
            signed(runningCount);

        feedback.style.color = "#ff7777";
    }

    const attempts = countCorrect + countWrong;

    const accuracy = attempts > 0
        ? countCorrect / attempts * 100
        : 0;

    $("count-correct").textContent = countCorrect;

    $("count-wrong").textContent = countWrong;

    $("count-accuracy").textContent =
        accuracy.toFixed(1) + "%";

    input.value = "";
});

$("reset").addEventListener("click", () => {
    lastChecked = "";
    $("count-feedback").textContent = "";
});

$("decks").addEventListener("change", () => {
    lastChecked = "";
    $("count-feedback").textContent = "";
});


// GUARDADO AUTOMÁTICO

function saveProgress() {
    const progress = {
        balance,
        hands,
        wins,
        losses,
        pushes,
        countCorrect,
        countWrong,
        decks: $("decks").value,
        extraPlayers: $("extra-players").value,
        speed: $("deal-speed").value,
        penetration: penetration.value,
        showCount: $("show-count").checked
    };

    try {
        localStorage.setItem(
            "blackjackProgress",
            JSON.stringify(progress)
        );
    } catch (error) {
        console.warn("No se pudo guardar el progreso.");
    }
}

// RECUPERAR PROGRESO

function loadProgress() {
    try {
        const saved = localStorage.getItem(
            "blackjackProgress"
        );

        if (!saved) return;

        const progress = JSON.parse(saved);

        balance = progress.balance ?? 1000;
        hands = progress.hands ?? 0;
        wins = progress.wins ?? 0;
        losses = progress.losses ?? 0;
        pushes = progress.pushes ?? 0;

        countCorrect = progress.countCorrect ?? 0;
        countWrong = progress.countWrong ?? 0;

        $("decks").value = progress.decks ?? "6";

        $("extra-players").value =
            progress.extraPlayers ?? "3";

        $("deal-speed").value =
            progress.speed ?? "500";

        penetration.value =
            progress.penetration ?? "75";

        $("show-count").checked =
            progress.showCount ?? true;

        $("count-correct").textContent = countCorrect;
        $("count-wrong").textContent = countWrong;

        const attempts = countCorrect + countWrong;

        const accuracy = attempts > 0
            ? countCorrect / attempts * 100
            : 0;

        $("count-accuracy").textContent =
            accuracy.toFixed(1) + "%";

        newShoe();

    } catch (error) {
        console.warn("No se pudo recuperar el progreso.");
    }
}

// CARGAR DATOS AL ABRIR

loadProgress();

// GUARDAR AL TERMINAR CADA RONDA

const originalSettleRound = settleRound;

settleRound = function () {
    originalSettleRound();
    saveProgress();
};

// GUARDAR ESTADÍSTICAS DE ENTRENAMIENTO

$("check-count").addEventListener(
    "click",
    saveProgress
);

// GUARDAR CONFIGURACIONES

[
    "decks",
    "extra-players",
    "deal-speed",
    "penetration",
    "show-count"
].forEach(id => {
    $(id).addEventListener("change", () => {
        if (!playing && !dealing) {
            saveProgress();
        }
    });
});

resetBalance.addEventListener("click", () => {
    if (!playing && !dealing) {
        saveProgress();
    }
});

// ACTIVAR SERVICE WORKER

if ("serviceWorker" in navigator &&
    location.protocol !== "file:") {

    window.addEventListener("load", () => {

        navigator.serviceWorker.register("./sw.js")
            .then(registration => {
                console.log("Service Worker activado");
            })
            .catch(error => {
                console.error("Error Service Worker:", error);
            });

    });
}
