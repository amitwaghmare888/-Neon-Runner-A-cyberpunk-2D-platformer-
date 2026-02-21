// CPU State
let registers = {
    PC: 0,
    ACC: 0,
    R1: 0,
    R2: 0,
    R3: 0,
    R4: 0
};

// DOM Elements
const editor = document.getElementById('code-editor');
const consoleLog = document.getElementById('console-log');

// Utility to log to our custom console
function log(msg, type = 'normal') {
    const p = document.createElement('p');
    p.textContent = msg;
    if (type === 'error') p.className = 'error';
    if (type === 'success') p.className = 'success';
    consoleLog.appendChild(p);
    consoleLog.scrollTop = consoleLog.scrollHeight;
}

// Update DOM to match JS State
function updateUI() {
    for (let reg in registers) {
        document.getElementById(`reg-${reg}`).textContent = registers[reg];
    }
}

// Reset System
function resetCPU() {
    for (let reg in registers) registers[reg] = 0;
    consoleLog.innerHTML = '';
    updateUI();
    log("System Reset", "success");
}

// The Execution Engine
function executeInstruction(line) {
    // Remove extra spaces and split
    const parts = line.trim().split(/\s+/);
    if (parts.length === 0 || parts[0] === "") return; // Skip empty lines

    const instruction = parts[0].toUpperCase();
    const arg1 = parts[1] ? parts[1].toUpperCase() : null;
    const arg2 = parts[2] ? parseInt(parts[2], 10) : null;

    registers.PC++; // Increment Program Counter

    switch (instruction) {
        case 'MOV':
            // E.g., MOV R1 10
            if (registers.hasOwnProperty(arg1) && !isNaN(arg2)) {
                registers[arg1] = arg2;
                log(`Executed: MOV ${arg1} ${arg2}`);
            } else {
                log(`Syntax Error: Invalid MOV instruction -> ${line}`, "error");
            }
            break;

        case 'ADD':
            // E.g., ADD R1 (Adds R1 to ACC)
            if (registers.hasOwnProperty(arg1)) {
                registers.ACC += registers[arg1];
                log(`Executed: ADD ${arg1}`);
            } else {
                log(`Error: Invalid Register for ADD -> ${line}`, "error");
            }
            break;

        case 'SUB':
            // E.g., SUB R2 (Subtracts R2 from ACC)
            if (registers.hasOwnProperty(arg1)) {
                registers.ACC -= registers[arg1];
                log(`Executed: SUB ${arg1}`);
            } else {
                log(`Error: Invalid Register for SUB -> ${line}`, "error");
            }
            break;

        default:
            log(`Unknown Instruction: ${instruction}`, "error");
    }
}

// Run the Code
function runCode() {
    resetCPU();
    const codeLines = editor.value.split('\n');
    
    codeLines.forEach(line => {
        executeInstruction(line);
    });
    
    updateUI();
    log("Execution Complete", "success");
}

// Event Listeners
document.getElementById('btn-run').addEventListener('click', runCode);
document.getElementById('btn-reset').addEventListener('click', resetCPU);

// Initial UI setup
updateUI();