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
   * initialState: string,
   * notesWithPlant: string[]
   * }} Initial state and notes with plants.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let blocks = input.trim().split(/\r?\n\r?\n/);
    if (blocks.length != 2)
      throw new Error("Input structure is not valid");

    let match;
    if ((match = blocks[0].match(/^initial state: ([#\.]+)$/)) == null)
      throw new Error("Invalid data in line 1");

    let initialState = match[1];
    let notesWithPlant = [];
    let notesWithoutPlant = [];

    blocks[1].split(/\r?\n/).forEach((line, index) => {
      let match;
      if ((match = line.match(/^([#\.]{5}) => ([#\.])$/)) == null)
        throw new Error("Invalid data in line 1");
      if (notesWithPlant.indexOf(match[1]) >= 0 || notesWithoutPlant.indexOf(match[1]) >= 0)
        throw new Error(`Duplicate entry "${match[1]}"`);
      if (match[2] == "#")
        notesWithPlant.push(match[1]);
      else
        notesWithoutPlant.push(match[1]);
    });

    consoleLine.innerHTML += " done.";
    return { initialState, notesWithPlant };
  }
 

  /**
   * Finds the sum of the numbers of all pots which contain a plant after 20 generations (part 1) or 50000000000 generations (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Sum of the numbers of all pots which contain a plant after 20 generations (part 1) or 50000000000 generations (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let {initialState, notesWithPlant} = this.parse(input);
      let numberOfGenerations = part == 1 ? 20 : 50000000000;
      let startNumber = 0;

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let state = initialState;
      let sumOfNumbers = 0;
      // Map of states as keys and {generation, startNumber} as value
      let stateMap = new Map();
      for (let generation = 1; generation <= numberOfGenerations; generation++) {
        // Create new generation
        state = "...." + state + "....";
        startNumber -= 4;
        let newState = "..";
        for (let i = 2; i < state.length - 2; i++)
          newState += notesWithPlant.indexOf(state.substring(i - 2, i + 3)) >= 0 ? "#" : "."
        state = newState;
        
        // Compact state
        let firstIndex = state.indexOf("#");
        let lastIndex = state.lastIndexOf("#");
        state = state.substring(firstIndex, lastIndex + 1);
        startNumber += firstIndex;

        // Check if the same state has been encountered before
        let previousGenerationWithSameState = stateMap.get(state);
        if (previousGenerationWithSameState != undefined) {
          let previousGeneration = previousGenerationWithSameState.generation;
          let previousStartNumber = previousGenerationWithSameState.startNumber;

          if (visualization) {
            visConsole.addLine();
            visConsole.addLine(`Generation ${generation} has the same state as the generation ${previousGeneration}.`)
            visConsole.addLine(`Generation ${previousGeneration} first plant number is ${previousStartNumber}.`)
            visConsole.addLine(`Generation ${generation} first plant number is ${startNumber}.`)
          }
         
          let numberOfGenerationCyclesToAdd = Math.floor((numberOfGenerations - generation) / (generation - previousGeneration));
          startNumber += (startNumber - previousStartNumber) * numberOfGenerationCyclesToAdd;
          generation += (generation - previousGeneration) * numberOfGenerationCyclesToAdd;

          if (visualization) {
            visConsole.addLine(`Generation ${generation} will have the same state with the first plant number being ${startNumber}.`)
            visConsole.addLine();
          }
        }
        else
          stateMap.set(state, {generation: generation, startNumber: startNumber});

        // Calculate the sum of numbers
        sumOfNumbers = state.split("").reduce((acc, e, i) => acc + (e == "#" ? startNumber + i : 0), 0);
        
        if (visualization)
          visConsole.addLine(`Generation ${generation} sum of plant numbers: ${sumOfNumbers}.`)
      }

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