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
   * @returns {{
   * numberOfPlayers: number,
   * maxMarbleNumber: number
   * }} Number of players and maximum marble number.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let match = input.trim().match(/^(\d+) players; last marble is worth (\d+) points$/);
    if (match == null)
      throw new Error("Invalid input data");

    let numberOfPlayers = parseInt(match[1]);
    let maxMarbleNumber = parseInt(match[2]);

    consoleLine.innerHTML += " done.";
    return {numberOfPlayers, maxMarbleNumber};
  }

  /**
   * Finds the winning Elf's score.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Winning Elf's score.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let {numberOfPlayers, maxMarbleNumber} = this.parse(input);
      if (part == 2)
        maxMarbleNumber *= 100;

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let playerScores = new Array(numberOfPlayers).fill(0);
      let currentMarble = new Marble(0);

      for (let marbleNumber = 1, playerIndex = 0; marbleNumber <= maxMarbleNumber; marbleNumber++, playerIndex = (playerIndex + 1) % numberOfPlayers) {
        if (marbleNumber % 23 == 0) {
          let marbleToRemove = currentMarble;
          for (let i = 0; i < 7; i++)
            marbleToRemove = marbleToRemove.counterclockwise;
          currentMarble = marbleToRemove.clockwise;
          playerScores[playerIndex] += marbleNumber;
          playerScores[playerIndex] += marbleToRemove.remove().number;
        }
        else
          currentMarble = currentMarble.clockwise.addClockwise(new Marble(marbleNumber));
      }

      if (visualization) {
        for (let i = 0; i < playerScores.length; i++)
          visConsole.addLine(`Player ${i + 1}: ${playerScores[i]}.`)
      }

      return Math.max(...playerScores);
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
 * Puzzle marble class.
 */
class Marble {
  /**
   * @param {number} number Number.
   */
  constructor(number) {
    /**
     * Number.
     * @type {number}
     */
    this.number = number;
    /**
     * Marble clockwise from this marble.
     * @type {Marble}
     */
    this.clockwise = this;
    /**
     * Marble counterclockwise from this marble.
     * @type {Marble}
     */
    this.counterclockwise = this;
  }

  /**
   * Adds a marble clockwise from this marble.
   * @param {Marble} marble
   * @returns {Marble} Added marble.
   */
  addClockwise(marble) {
    marble.clockwise = this.clockwise;
    marble.counterclockwise = this;
    this.clockwise.counterclockwise = marble;
    this.clockwise = marble;
    return marble;
  }

  /**
   * Adds a marble counterclockwise from this marble.
   * @param {Marble} marble 
   * @returns {Marble} Added marble. 
   */
  addCounterclockwise(marble) {
    marble.clockwise = this;
    marble.counterclockwise = this.counterclockwise;
    this.counterclockwise.clockwise = marble;
    this.counterclockwise = marble;
    return marble;
  }

  /**
   * Removes the marble from the circle.
   * @returns {Marble} Removed marble. 
   */
  remove() {
    this.clockwise.counterclockwise = this.counterclockwise;    
    this.counterclockwise.clockwise = this.clockwise;
    this.clockwise = this.counterclockwise = this;
    return this;
  }
}