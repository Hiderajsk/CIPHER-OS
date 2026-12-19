
/* =========================================================
   CIPHER OS — TERMINAL
   File: js/core/terminal.js

   Purpose:
   Provides a simulated command-line interface.

   Security:
   This terminal does not execute operating-system commands.
   It only processes commands registered in this module.
========================================================= */

(function (global) {
    "use strict";

    global.CipherOS = global.CipherOS || {};

    const commandHistory = [];

    let terminalInstanceCount = 0;

    const Terminal = {

        commands: {},

        /**
         * Register a command.
         */
        register(name, description, callback) {

            this.commands[name.toLowerCase()] = {
                description,
                callback
            };

        },


        /**
         * Create a terminal window.
         */
        open() {

            const id = `terminal-${++terminalInstanceCount}`;

            const content = `

                <div class="terminal-window-body">

                    <div class="terminal-output"
                         id="${id}-output"
                         aria-live="polite">

                        <div class="terminal-line">
                            CIPHER OS TERMINAL [VERSION 1.0.0]
                        </div>

                        <div class="terminal-line info">
                            Simulated command environment.
                        </div>

                        <div class="terminal-line info">
                            Type 'help' to view available commands.
                        </div>

                        <br>

                    </div>

                    <form class="terminal-input-row"
                          id="${id}-form">

                        <span class="terminal-prompt">
                            cipher@system:~$
                        </span>

                        <input
                            type="text"
                            id="${id}-input"
                            class="terminal-input"
                            autocomplete="off"
                            spellcheck="false"
                            aria-label="Terminal command"
                        >

                        <span class="terminal-cursor">▌</span>

                    </form>

                </div>
            `;

            const element = global.CipherOS.WindowManager.open({

                id,
                title: "CIPHER OS TERMINAL",
                icon: ">_",
                width: 580,
                height: 390,
                content,
                className: "terminal-window"

            });

            if (!element) return;

            this.attachInput(id);

            window.setTimeout(() => {

                document.getElementById(`${id}-input`)?.focus();

            }, 100);

        },


        /**
         * Attach input events to a terminal instance.
         */
        attachInput(id) {

            const form = document.getElementById(`${id}-form`);
            const input = document.getElementById(`${id}-input`);

            if (!form || !input) return;

            form.addEventListener("submit", event => {

                event.preventDefault();

                const command = input.value.trim();

                if (!command) return;

                commandHistory.push(command);

                this.write(id, `cipher@system:~$ ${command}`, "command");

                input.value = "";

                this.execute(id, command);

            });

        },


        /**
         * Write output to a terminal.
         */
        write(id, message, type = "") {

            const output = document.getElementById(`${id}-output`);

            if (!output) return;

            const line = document.createElement("div");

            line.className = `terminal-line ${type}`;

            // textContent prevents HTML injection.
            line.textContent = String(message);

            output.appendChild(line);

            output.scrollTop = output.scrollHeight;

        },


        /**
         * Clear terminal output.
         */
        clear(id) {

            const output = document.getElementById(`${id}-output`);

            if (output) {
                output.replaceChildren();
            }

        },


        /**
         * Execute a registered simulated command.
         */
        execute(id, rawCommand) {

            const parts = rawCommand.trim().split(/\s+/);

            const name = parts.shift().toLowerCase();

            const args = parts;

            const command = this.commands[name];

            if (!command) {

                this.write(
                    id,
                    `Command not found: ${name}. Type 'help'.`,
                    "error"
                );

                return;

            }

            try {

                command.callback({
                    id,
                    args,
                    terminal: this
                });

            } catch (error) {

                console.error(error);

                this.write(
                    id,
                    "An internal command error occurred.",
                    "error"
                );

            }

        },


        /**
         * Return command history.
         */
        getHistory() {
            return [...commandHistory];
        }

    };


    /* =====================================================
       DEFAULT COMMANDS
    ====================================================== */

    Terminal.register("help", "Show available commands", context => {

        context.terminal.write(
            context.id,
            "AVAILABLE CIPHER OS COMMANDS:",
            "info"
        );

        Object.entries(Terminal.commands).forEach(([name, command]) => {

            context.terminal.write(
                context.id,
                `${name.padEnd(12)} - ${command.description}`
            );

        });

    });


    Terminal.register("clear", "Clear terminal", context => {

        context.terminal.clear(context.id);

    });


    Terminal.register("about", "Project information", context => {

        context.terminal.write(context.id, "CIPHER OS");
        context.terminal.write(
            context.id,
            "Interactive Cryptography and Cybersecurity Simulation Environment."
        );

        context.terminal.write(
            context.id,
            "Browser-based virtual workstation.",
            "info"
        );

    });


    Terminal.register("version", "Display system version", context => {

        context.terminal.write(context.id, "CIPHER OS VERSION 1.0.0");

    });


    Terminal.register("date", "Display date and time", context => {

        context.terminal.write(
            context.id,
            new Date().toString()
        );

    });


    Terminal.register("whoami", "Display simulated username", context => {

        context.terminal.write(
            context.id,
            "cipher@virtual-workstation"
        );

    });


    Terminal.register("apps", "List installed applications", context => {

        const applications = [
            "Image Steganography",
            "Enigma Machine",
            "Digital Signature",
            "AES Encryption",
            "QR Code Inspector"
        ];

        context.terminal.write(context.id, "INSTALLED MODULES:");

        applications.forEach((app, index) => {

            context.terminal.write(
                context.id,
                `${index + 1}. ${app}`
            );

        });

    });


    Terminal.register("status", "Display system status", context => {

        context.terminal.write(
            context.id,
            "SYSTEM STATUS: OPERATIONAL"
        );

        context.terminal.write(
            context.id,
            "EXECUTION MODE: BROWSER SIMULATION"
        );

        context.terminal.write(
            context.id,
            "NETWORK MONITORING: NOT CONNECTED"
        );

        context.terminal.write(
            context.id,
            "CRYPTOGRAPHIC MODULES: APPLICATION-DEPENDENT"
        );

    });


    Terminal.register("history", "Display command history", context => {

        const history = Terminal.getHistory();

        history.forEach((item, index) => {

            context.terminal.write(
                context.id,
                `${index + 1}  ${item}`
            );

        });

    });


    Terminal.register("exit", "Close terminal window", context => {

        global.CipherOS.WindowManager.close(context.id);

    });


    global.CipherOS.Terminal = Terminal;

})(window);
