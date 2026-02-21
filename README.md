# 🖥️ Mini-CPU Instruction Simulator

A web based, interactive CPU emulator that parses and executes a custom, simplified assembly language. Built entirely with vanilla web technologies, this tool allows users to write low-level code and visualize how memory registers and the accumulator respond in real-time.



## ✨ Features

* **Custom Lexical Parser:** Reads and tokenizes user input from the integrated code editor, handling standard instructions (`MOV`, `ADD`, `SUB`).
* **Live State Visualization:** Watch the Program Counter (PC), Accumulator (ACC), and General Purpose Registers (`R1`-`R4`) update dynamically as instructions are executed.
* **Integrated Console Logging:** Provides real-time feedback on executed commands, catching syntax errors and invalid memory assignments.
* **Zero Dependencies:** Built completely with vanilla HTML, CSS, and JavaScript for maximum performance and easy deployment.

## 🛠️ Technologies Used

* **HTML5:** Semantic structure for the editor and visualizer layout.
* **CSS3:** Flexbox and CSS Grid for a responsive, dark-themed "terminal" UI.
* **JavaScript (ES6+):** Handles the string parsing, execution logic, state management, and DOM manipulation.

## 🚀 How to Run Locally

Because this project uses vanilla web technologies, no build steps or package managers are required.

1. Clone the repository:
   ```bash
   git clone [https://github.com/yourusername/mini-cpu-simulator.git](https://github.com/yourusername/mini-cpu-simulator.git)