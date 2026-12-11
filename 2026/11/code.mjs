import { delay, Console, Range } from "../../utility.mjs";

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
    * @returns {Instruction[]} Instructions.
    */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let instructions = input.trim().split(/\r?\n/).map((line, index) => new Instruction(line));

    consoleLine.innerHTML += " done.";
    return instructions;
  }

  /**
   * Finds the location ID for item number 2026 (part 1) or the number of location IDs that produce item number 2026 (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Location ID for item number 2026 (part 1) or the number of location IDs that produce item number 2026 (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let instructions = this.parse(input);
      let acc = 2026;

      let visConsole = new Console();
      if (visualization) {
        this.visContainer.append(visConsole.container);
        visConsole.addLine(`acc = ${acc}`);
      }


      // Execute the instructions
      if (part == 1) {
        for (let instruction of instructions) {
          acc = instruction.execute(acc);
          if (visualization) {
            visConsole.addLine();
            visConsole.addLine(`After ${instruction.string}`);
            visConsole.addLine(`acc = ${acc}`);
          }
        }
        return acc;

      }
      
      // Execute the instructions in reverse
      else {
        instructions.reverse();
        let accRanges = [new Range(acc, acc)];
        let numberOfPossibleAccValues = 1;
        for (let instruction of instructions) {
          accRanges = instruction.executeReverse(accRanges);
          numberOfPossibleAccValues = accRanges.reduce((acc, e) => acc + (e.to - e.from + 1), 0);
          if (visualization) {
            visConsole.addLine();
            visConsole.addLine(`Before ${instruction.string}`);
            if (accRanges.length < 20)
              visConsole.addLine(`acc can be ${accRanges.map(e => e.from == e.to ? `${e.from}`: (e.from == e.to - 1 ? `${e.from}, ${e.to}` : `${e.from}..${e.to}`)).join(", ")}`);
            else
              visConsole.addLine(`acc can have ${numberOfPossibleAccValues} possible values`);
          }
        }
        return numberOfPossibleAccValues;
      }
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
 * Puzzle instruction class.
 */
class Instruction {
  /**
   * @param {number} string Instruction string.
   * @param {number} addend Addend.
   * @param {string|undefined} condition Condition (>, < or undefined).
   * @param {number|undefined} conditionValue Condition value.
   */
  constructor(string) {
    /**
     * Instruction string.
     * @type {number}
     */
    this.string = string;

    let match;
    if ((match = string.match(/^acc = ((acc \+ (-?\d+))|((-?\d+) - acc))( if acc (<|>) (-?\d+))?$/)) == null)
      throw new Error(`Invalid instruction ""${string}`);

    /**
     * Accumulator sign.
     * @type {number}
     */
    this.accSign = match[3] != undefined ? 1 : -1;
    /**
     * Addend.
     * @type {number}
     */
    this.addend = parseInt(match[3] != undefined ? match[3] : match[5]);
    /**
     * Condition (>, < or undefined).
     * @type {string|undefined}
     */
    this.condition = match[7];
    /**
     * Condition value.
     * @type {number|undefined}
     */
    this.conditionValue = parseInt(match[8]);;
  }

  /**
   * Executes the instructrion.
   * @param {number} acc Accumulator value before the instruction.
   * @returns {number} Accumulator value after the instruction.
   */
  execute(acc) {
    if (this.condition == undefined || (this.condition == ">" && acc > this.conditionValue) || (this.condition =="<" && acc < this.conditionValue))
      acc = acc * this.accSign + this.addend;
    return acc;
  }

  /**
   * Executes the instructrion in reverse.
   * @param {Range[]} accRanges Possible accumulator values after the instruction as an array of ranges.
   * @returns {Range[]} Possible accumulator values before the instruction as an array of ranges.
   */
  executeReverse(accRanges) {
    // Ranges with addition/subtraction executed in reverse
    let rangesWithOperationReversed = accRanges.map(e => {
      let newFrom = this.accSign * e.from  - this.accSign * this.addend;
      let newTo = this.accSign * e.to  - this.accSign * this.addend;
      return new Range(Math.min(newFrom, newTo), Math.max(newFrom, newTo));
    });

    let rangesThatDoNotSatisfyTheCondition = [];
    // If the condition is present
    if (this.condition != undefined) {
      let conditionRange = this.condition == ">" ? new Range(this.conditionValue + 1, Number.MAX_SAFE_INTEGER) : new Range(Number.MIN_SAFE_INTEGER, this.conditionValue - 1);
      let inversedConditionRange = this.condition == ">" ? new Range(Number.MIN_SAFE_INTEGER, this.conditionValue) : new Range(this.conditionValue, Number.MAX_SAFE_INTEGER);
      // Filter ranges with addition/subtraction executed in reverse leaving only those that satisfied the condition
      rangesWithOperationReversed = rangesWithOperationReversed.map(e => e.overlap(conditionRange)[1]).flat().filter(e => e != null);

      // Add ranges that do not satisfy the condition and therefore do not need addition/subtraction
      rangesThatDoNotSatisfyTheCondition = accRanges.map(e => e.overlap(inversedConditionRange)[1]).flat().filter(e => e != null);
    }
    
    return Range.combineInteger([...rangesWithOperationReversed, ...rangesThatDoNotSatisfyTheCondition]);
  }
}