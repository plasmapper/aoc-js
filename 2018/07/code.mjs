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
   * @returns {Step[]} Steps.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let steps = [];
    input.trim().split(/\r?\n/).forEach((line, index) => {
      let match = line.match(/^Step ([A-Z]) must be finished before step ([A-Z]) can begin.$/);
      if (match == null)
        throw new Error(`Invalid data in line ${index + 1}`);
      
      let prerequisite = steps.find(e => e.name == match[1]);
      if (prerequisite == undefined)
        steps.push(prerequisite = new Step(match[1]));
      
      let step = steps.find(e => e.name == match[2]);
      if (step == undefined)
        steps.push(step = new Step(match[2]));

      if (step.prerequisites.find(e => e.name == prerequisite.name) == undefined)
        step.prerequisites.push(prerequisite);
    });

    consoleLine.innerHTML += " done.";
    return steps;
  }

  /**
   * Finds the order of steps (part 1) or the number of seconds to complete all of the steps (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {string|number} Order of steps (part 1) or the number of seconds to complete all of the steps (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let steps = this.parse(input);
      let numberOfWorkers = part == 1 ? 1 : (steps.length < 10 ? 2 : 5);
      for (let step of steps)
        step.timeToDone = part == 1 ? 1 : (step.name.charCodeAt(0) - "A".charCodeAt(0) + (steps.length < 10 ? 1 : 61))

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      // Sort steps alphabetically
      steps.sort((a, b) => a.name.localeCompare(b.name));

      // Find the order of steps and the amount of time necessary to complete all of them
      let stepStartOrder = "";
      let time = 0;
      let workerStepIndexes = new Array(numberOfWorkers).fill(-1);
      
      for (let stepIsBeingExecuted = true, stepIsDone = true; stepIsBeingExecuted; time++) {
        let visConsoleStrings = [];
        stepIsBeingExecuted = false;

        // Workers execute steps
        for (let workerIndex = 0; workerIndex < numberOfWorkers; workerIndex++) {
          if (workerStepIndexes[workerIndex] >= 0) {
            steps[workerStepIndexes[workerIndex]].timeToDone--;
            if (steps[workerStepIndexes[workerIndex]].timeToDone == 0) {
              if (visualization && part == 2)
                visConsoleStrings.push(`Worker ${workerIndex + 1} finishes step ${steps[workerStepIndexes[workerIndex]].name}.`);
              stepIsDone = true;
              workerStepIndexes[workerIndex] = -1;
            }
            else
              stepIsBeingExecuted = true;
          }
        }

        // Workers start new steps
        if (stepIsDone) {
          for (let workerIndex = 0; workerIndex < numberOfWorkers; workerIndex++) {
            if (workerStepIndexes[workerIndex] < 0) {
              for (let stepIndex = 0; stepIndex < steps.length && workerStepIndexes[workerIndex] < 0; stepIndex++) {
                if (!steps[stepIndex].started && steps[stepIndex].prerequisites.every(e => e.timeToDone == 0)) {
                  if (visualization) {
                    if (part == 2)
                      visConsoleStrings.push(`Worker ${workerIndex + 1} starts step ${steps[stepIndex].name}.`);
                    else
                      visConsole.addLine(`Step ${steps[stepIndex].name} is finished.`);
                  }
                  workerStepIndexes[workerIndex] = stepIndex;
                  steps[stepIndex].started = true;
                  stepStartOrder += steps[stepIndex].name;
                  stepIsBeingExecuted = true;
                }
              }
            }
          }
        }


        if (visualization && part == 2 && visConsoleStrings.length > 0) {
          visConsole.addLine(`Second ${time}:`);
          for (let visConsoleString of visConsoleStrings)
            visConsole.addLine("  " + visConsoleString);
        }

        stepIsDone = false;
      }

      return part == 1 ? stepStartOrder : time - 1;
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
 * Puzzle step class.
 */
class Step {
  /**
   * @param {string} name Name.
   */
  constructor(name) {
    /**
     * Name.
     * @type {string}
     */
    this.name = name;
    /**
     * Prerequisites.
     * @type {Step[]}
     */
    this.prerequisites = [];
    /**
     * True if the step is started.
     * @type {boolean}
     */
    this.started = false;
    /**
     * Time to done.
     * @type {number}
     */
    this.timeToDone = 1;
  }
}