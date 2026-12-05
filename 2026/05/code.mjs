import { delay, Console } from "../../utility.mjs";

export default class  {
  /**
   * @param {Console} solConsole Solution console.
   * @param {HTMLElement} visContainer Visualization container.
   */
  constructor(solConsole, visContainer) {
    this.isSolving = false;
    this.isStopping = false;
    this.solConsole = typeof solConsole !== "undefined" ? solConsole : new Console();
    this.visContainer = visContainer;
  }
  
  /**
   * Parses the puzzle input.
   * @param {string} input Puzzle input.
   * @returns {Button[]} Buttons.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let buttons = input.trim().split(" ").map((button, index) => new Button(button));

    consoleLine.innerHTML += " done.";
    return buttons;
  }

  /**
   * Finds the sum of every number reachable in at most three (part 1) or any number (part 2) of button presses.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Sum of every number reachable in at most three (part 1) or any number (part 2) of button presses.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let buttons = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let numberButtonMap = new Map();
      numberButtonMap.set(0, "no buttons pressed");

      let currentNumbers = [0];
      for (let i = 0; (part == 1 && i < 3) || (part == 2 && i < 100 && currentNumbers.length > 0); i++) {
        let newNumbers = [];
        for (let number of currentNumbers) {
          for (let button of buttons) {
            let newNumber = button.press(number);
            if ((part == 1 || newNumber < 10000) && !numberButtonMap.has(newNumber) && newNumbers.indexOf(newNumber) < 0) {
              numberButtonMap.set(newNumber, (number == 0 ? "" : numberButtonMap.get(number)) + button.stringRepresentation);
              newNumbers.push(newNumber);
            }
          }
        }
        currentNumbers = newNumbers;
      }

      if (visualization) {
        for (let numberButtonMapEntry of [...numberButtonMap.entries()].sort((a, b) => a[0] - b[0]))
          visConsole.addLine(`${numberButtonMapEntry[0]}: ${numberButtonMapEntry[1]}`);
      }
      
      let sumOfNumbers = [...numberButtonMap.keys()].reduce((acc, e) => acc + e, 0);

      return sumOfNumbers;
    }
    
    finally {
      this.isSolving = false;
    }
  }

  /**
   * Stops solving the puzzle.
   */
  async stopSolving() {
    this.isStopping = true;
    while (this.isSolving)
      await(delay(10));
    this.isStopping = false;
  }
}

/**
 * Puzzle button class.
 */
class Button {
  /**
   * @param {string} stringRepresentation String representation.
   */
  constructor(stringRepresentation) {
    /**
     * String representation.
     * @type {string}
     */
    this.stringRepresentation = stringRepresentation;
    /**
     * Action.
     * @type {string}
     */
    this.action;
    /**
     * Parameters.
     * @type {number[]}
     */
    this.parameters = [];

    let match;
    if ((match = stringRepresentation.match(/^\[(\d)\]$/)) != null) {
      this.action ="print";
      this.parameters = [parseInt(match[1])];
    }
    else if ((match = stringRepresentation.match(/^\[\*(\d)\]$/)) != null) {
      this.action ="*";
      this.parameters = [parseInt(match[1])];
    }
    else if ((match = stringRepresentation.match(/^\[\/(\d)\]$/)) != null) {
      this.action ="/";
      this.parameters = [parseInt(match[1])];
    }
    else if ((match = stringRepresentation.match(/^\[(\d)->(\d)\]$/)) != null) {
      this.action ="->";
      this.parameters = [parseInt(match[1]), parseInt(match[2])];
    }
    else if (stringRepresentation == "[oct]")
      this.action ="oct";
    else if (stringRepresentation == "[bksp]")
      this.action ="bksp";
    else
      throw new Error(`Unknown button representation ${this.stringRepresentation}`);
  }

  /**
   * Calculates the result of the button being pressed.
   * @param {number} currentNumber Current number.
   * @returns {number} Result number.
   */
  press(currentNumber) {
    if (this.action == "print")
      return currentNumber * 10 + this.parameters[0];
    else if (this.action == "*")
      return currentNumber * this.parameters[0];
    else if (this.action == "/")
      return Math.floor(currentNumber / this.parameters[0]);
    else if (this.action == "->")
      return parseInt(`${currentNumber}`.replaceAll(`${this.parameters[0]}`, `${this.parameters[1]}`));
    else if (this.action == "oct") {
      let octRepresentation = 0;
      for (let multiplier = 1; currentNumber > 0; currentNumber = Math.floor(currentNumber / 8), multiplier *= 10)
        octRepresentation += currentNumber % 8 * multiplier;
      return octRepresentation;
    }
    else if (this.action == "bksp")
      return Math.floor(currentNumber / 10);
    else
      throw new Error(`Unknown action "${this.action}"`);
  }
}