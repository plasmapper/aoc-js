import { delay, Console, Vector3D, leastCommonMultiple } from "../../utility.mjs";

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
    * @returns {Vector3D[]} Moon positions.
    */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let moonPositions = input.trim().split(/\r?\n/).map((line, index) => {
      let match = line.match(/^<x=(-?\d+), y=(-?\d+), z=(-?\d+)>$/);
      if (match == null)
        throw new Error(`Invalid data in line ${index + 1}`);
      return new Vector3D(parseInt(match[1]), parseInt(match[2]), parseInt(match[3]));
    });

    consoleLine.innerHTML += " done.";
    return moonPositions;
  }

  /**
   * Finds the total energy after the specified number of steps (part 1) or the number of steps to reach the first state that exactly matches a previous state (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Total energy after the specified number of steps (part 1) or the number of steps to reach the first state that exactly matches a previous state (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let moonPositions = this.parse(input);
      let testPositions = [new Vector3D(-8, -10, 0), new Vector3D(5, 5, 10), new Vector3D(2, -7, 3), new Vector3D(9, -8, -3)];
      let numberOfSteps = moonPositions.every((e, i) => e.equals(testPositions[i])) ? 100 : 1000;

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      // Simulate moon motion
      if (part == 1) {
        let moonVelocities = moonPositions.map(e => new Vector3D(0, 0, 0));
        for (let step = 0; step < numberOfSteps; step++) {
          for (let mi1 = 0; mi1 < moonPositions.length; mi1++) {
            for (let mi2 = mi1 + 1; mi2 < moonPositions.length; mi2++) {
              if (moonPositions[mi1].x != moonPositions[mi2].x) {
                moonVelocities[mi1].x += Math.sign(moonPositions[mi2].x - moonPositions[mi1].x);
                moonVelocities[mi2].x -= Math.sign(moonPositions[mi2].x - moonPositions[mi1].x);
              }
              if (moonPositions[mi1].y != moonPositions[mi2].y) {
                moonVelocities[mi1].y += Math.sign(moonPositions[mi2].y - moonPositions[mi1].y);
                moonVelocities[mi2].y -= Math.sign(moonPositions[mi2].y - moonPositions[mi1].y);
              }
              if (moonPositions[mi1].z != moonPositions[mi2].z) {
                moonVelocities[mi1].z += Math.sign(moonPositions[mi2].z - moonPositions[mi1].z);
                moonVelocities[mi2].z -= Math.sign(moonPositions[mi2].z - moonPositions[mi1].z);
              }
            }
          }

          moonPositions.forEach((e, i) => e.add(moonVelocities[i]));
        }

        if (visualization) {
          visConsole.addLine(`After ${numberOfSteps} steps:`)
          for (let i = 0; i < moonPositions.length; i++) {
            visConsole.addLine(`x=${moonPositions[i].x}, y=${moonPositions[i].y}, z=${moonPositions[i].z}`);
            visConsole.addLine(`vx=${moonVelocities[i].x}, vy=${moonVelocities[i].y}, vz=${moonVelocities[i].z}`);
            visConsole.addLine(`pot=${moonPositions[i].manhattanLength()}, kin=${moonVelocities[i].manhattanLength()}, `
              + `total=<span class="highlighted">${moonPositions[i].manhattanLength() * moonVelocities[i].manhattanLength()}</span>`);
            visConsole.addLine();
          }
        }

        return moonPositions.reduce((acc, e, i) => acc + e.manhattanLength() * moonVelocities[i].manhattanLength(), 0);
      }

      // Find periods for X, Y, Z and overall motion
      else {
        let axisPeriods = [];        
        for (let i = 0; i < 3; i++) {
          let coordinates = moonPositions.map(e => i == 0 ? e.x : (i == 1 ? e.y : e.z));
          let velocities = moonPositions.map(e => 0);

          let stateSet = new Map();
          let periodicMotionStartStep;
          for (let step = 0; (periodicMotionStartStep = stateSet.get(`${coordinates.join(",")},${velocities.join(",")}`)) == undefined; step++) {
            stateSet.set(`${coordinates.join(",")},${velocities.join(",")}`, step);
            for (let mi1 = 0; mi1 < moonPositions.length; mi1++) {
              for (let mi2 = mi1 + 1; mi2 < moonPositions.length; mi2++) {
                if (coordinates[mi1] != coordinates[mi2]) {
                  velocities[mi1] += Math.sign(coordinates[mi2] - coordinates[mi1]);
                  velocities[mi2] -= Math.sign(coordinates[mi2] - coordinates[mi1]);
                }
              }
            }
            coordinates = coordinates.map((e, i) => e + velocities[i]);
          }

          if (periodicMotionStartStep != 0)
            throw new Error("Solution no found (solution is based on the assumption that moons return periodically to the initial state)");
          
          axisPeriods.push(stateSet.size - periodicMotionStartStep);
        }

        let period = leastCommonMultiple(axisPeriods[0], leastCommonMultiple(axisPeriods[1], axisPeriods[2]));

        if (visualization) {
          visConsole.addLine(`X motion repeats every ${axisPeriods[0]} step${axisPeriods[0] == 1 ? "" : "s"}.`);
          visConsole.addLine(`Y motion repeats every ${axisPeriods[1]} step${axisPeriods[1] == 1 ? "" : "s"}.`);
          visConsole.addLine(`Z motion repeats every ${axisPeriods[2]} step${axisPeriods[2] == 1 ? "" : "s"}.`);
          visConsole.addLine(`Motion repeats every <span class="highlighted">${period}</span> step${period == 1 ? "" : "s"}.`);
        }

        return period;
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