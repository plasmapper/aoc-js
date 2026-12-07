import { delay, Console, Vector2D, leastCommonMultiple } from "../../utility.mjs";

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
    * locationNames: string[],
    * systemCoefficients: number[][],
    * systemConstantTerms: Vector2D[],
    * }} Location names and the coefficients and the constant terms of the system of equations for location coordinates.
    */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let locationNames = [];

    // Fill the location array
    let lines = input.trim().split(/\r?\n/);
    lines.forEach((line, index) => {
      let match;
      let lineLocationNames = []
      if ((match = line.match(/^([A-Z]+) is at (-?\d+),(-?\d+)$/)) != null)
        lineLocationNames.push(match[1]);
      else if ((match = line.match(/^([A-Z]+) is ([\+\-]\d+),([\+\-]\d+) from ([A-Z]+)$/)) != null)
        lineLocationNames.push(match[1], match[4]);
      else if ((match = line.match(/^([A-Z]+) is between ([A-Z]+) and ([A-Z]+)$/)) != null)
        lineLocationNames.push(match[1], match[2], match[3]);
      else
        throw new Error(`Invalid data in line ${index + 1}`);

      for (let locationName of lineLocationNames) {
        if (locationNames.indexOf(locationName) < 0)
          locationNames.push(locationName);
      }
    });

    // Fill the system of equations
    let systemCoefficients = new Array(lines.length).fill(0).map(e => new Array(locationNames.length).fill(0));
    let systemConstantTerms = new Array(lines.length).fill(new Vector2D(0, 0));
    
    lines.forEach((line, lineIndex) => {
      let match;
      if ((match = line.match(/^([A-Z]+) is at (-?\d+),(-?\d+)$/)) != null) {
        let locationIndex = locationNames.findIndex(e => e == match[1]);
        systemCoefficients[lineIndex][locationIndex] = 1;
        systemConstantTerms[lineIndex] = new Vector2D(parseInt(match[2]), parseInt(match[3]));
      }
      else if ((match = line.match(/^([A-Z]+) is ([\+\-]\d+),([\+\-]\d+) from ([A-Z]+)$/)) != null) {
        let locationIndexes = [locationNames.findIndex(e => e == match[1]),
          locationNames.findIndex(e => e == match[4])];
        systemCoefficients[lineIndex][locationIndexes[0]] = 1;
        systemCoefficients[lineIndex][locationIndexes[1]] = -1;
        systemConstantTerms[lineIndex] = new Vector2D(parseInt(match[2]), parseInt(match[3]));
      }
      else if ((match = line.match(/^([A-Z]+) is between ([A-Z]+) and ([A-Z]+)$/)) != null) {
        let locationIndexes = [locationNames.findIndex(e => e == match[1]),
          locationNames.findIndex(e => e == match[2]),
          locationNames.findIndex(e => e == match[3])];
        systemCoefficients[lineIndex][locationIndexes[0]] = 2;
        systemCoefficients[lineIndex][locationIndexes[1]] = -1;
        systemCoefficients[lineIndex][locationIndexes[2]] = -1;
      }
      else
        throw new Error(`Invalid data in line ${index + 1}`);
    });

    consoleLine.innerHTML += " done.";
    return {locationNames, systemCoefficients, systemConstantTerms};
  }

  /**
   * Finds the coordinates of the SHOVEL (part 1) or X (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {string} Coordinates of the SHOVEL (part 1) or X (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      // System of equations (kij - coefficients, Lj - location coordinates (variables), Ci - constant terms):
      // k11 * L1 + k12 * L2 + .... = C1
      // k21 * L1 + k22 * L2 + .... = C2
      let {locationNames, systemCoefficients, systemConstantTerms} = this.parse(input);
      let locationOfInterestName = part == 1 ? "SHOVEL" : "X";

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let locationOfInterestIndex = locationNames.findIndex(e => e == locationOfInterestName);
      if (locationOfInterestIndex < 0)
        throw new Error(`${locationOfInterestName} not found`);

      // Place the equation with the location of interest (equation of interest) having non-zero coefficient as the first one
      let equationOfInterestIndex = systemCoefficients.findIndex(e => e[locationOfInterestIndex] != 0);
      systemCoefficients = [systemCoefficients[equationOfInterestIndex], ...systemCoefficients.filter((e, i) => i != equationOfInterestIndex)];
      systemConstantTerms = [systemConstantTerms[equationOfInterestIndex], ...systemConstantTerms.filter((e, i) => i != equationOfInterestIndex)];

      // Perform substitutions until only the variable of interest has a non-zero coefficient in the equation of interest
      for (let substitutionMade = true; substitutionMade;) {
        substitutionMade = false;
        // Select the variable to be substituted from the first equation (not the variable of interest)
        let substituteIndex = systemCoefficients[0].findIndex((e, i) => e != 0 && i != locationOfInterestIndex);
        if (substituteIndex >= 0) {
          for (let equationIndex1 = 1; equationIndex1 < systemCoefficients.length && !substitutionMade; equationIndex1++) {
            let coefficients1 = systemCoefficients[equationIndex1];
            let constantTerm1 = systemConstantTerms[equationIndex1];
            // Find the equation that has the substitution variable with a non-zero coefficient (substitution source equation)
            if (coefficients1[substituteIndex] != 0) {
              let newSystemCoefficients = [];
              let newSytemConstantTerms = [];
              // Perform the substitution in all equations
              for (let equationIndex2 = 0; equationIndex2 < systemCoefficients.length; equationIndex2++) {
                // Omit the substitution source equation
                if (equationIndex2 != equationIndex1) {
                  let coefficients2 = systemCoefficients[equationIndex2];
                  let constantTerm2 = systemConstantTerms[equationIndex2];
                  // If the substitution destination equation has the substitution variable
                  if (systemCoefficients[equationIndex2][substituteIndex] != 0) {
                    // To prevent divisions multiply both equations so that the substitution variable has the same coefficient in both
                    let lcm = leastCommonMultiple(Math.abs(coefficients1[substituteIndex]), Math.abs(coefficients2[substituteIndex]));
                    let k1 = lcm / Math.abs(coefficients1[substituteIndex]), k2 = lcm / Math.abs(coefficients2[substituteIndex]);
                    // Make the substitution variable have different signs in the equations
                    if (Math.sign(coefficients1[substituteIndex]) == Math.sign(coefficients2[substituteIndex])) {
                      coefficients2 = coefficients2.map(e => -e);
                      constantTerm2 = new Vector2D(-constantTerm2.x, -constantTerm2.y);
                    }
                    // Add the equations (so that the substitution variable disappears)
                    newSystemCoefficients.push(coefficients2.map((e, i) => e * k2 + coefficients1[i] * k1));
                    newSytemConstantTerms.push(constantTerm2.clone().multiply(k2).add(constantTerm1.clone().multiply(k1)));
                  }
                  else {
                    newSystemCoefficients.push(coefficients2);
                    newSytemConstantTerms.push(constantTerm2);
                  }
                }
              }
              substitutionMade = true;
              systemCoefficients = newSystemCoefficients;
              systemConstantTerms = newSytemConstantTerms;
            }
          }
        }
      }

      if (systemCoefficients[0].reduce((acc, e) => acc + (e != 0 ? 1 : 0), 0) != 1 || systemCoefficients[0][locationOfInterestIndex] == 0)
        throw new Error("Solution not found");

      let coordinates = systemConstantTerms[0].divide(systemCoefficients[0][locationOfInterestIndex]);

      if (visualization)
        visConsole.addLine(`${locationOfInterestName} is at ${coordinates.x},${coordinates.y}.`);

      return `${coordinates.x},${coordinates.y}`;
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