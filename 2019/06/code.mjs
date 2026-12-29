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
    * @returns {Object} Center of mass.
    */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let objects = [];
    input.trim().split(/\r?\n/).forEach((line, index) => {
      let match = line.match(/^(.+)\)(.+)$/);
      if (match == null)
        throw new Error(`Invalid data in line ${index + 1}`);
      
      let object1 = objects.find(e => e.name == match[1]);
      if (object1 == undefined)
        objects.push(object1 = new Object(match[1]));
      let object2 = objects.find(e => e.name == match[2]);
      if (object2 == undefined)
        objects.push(object2 = new Object(match[2]));
      
      if (object2.parent != null) {
        if (object2.parent != object1)
          throw new Error(`Object ${object2.name} orbits more than one object`);
      }
      else {
        object2.parent = object1;
        object1.children.push(object2);
      }
    });

    let centerOfMass = objects.find(e => e.name == "COM");
    if (centerOfMass == undefined)
      throw new Error("Center of Mass not found");
    if (centerOfMass.parent != null)
      throw new Error("Center of Mass orbits another object");
    if (objects.find(e => e.parent == null && e != centerOfMass) != undefined)
      throw new Error("Not all objects orbit the Center of Mass");

    consoleLine.innerHTML += " done.";
    return centerOfMass;
  }

  /**
   * Finds the total number of orbits (part 1) or the minimum number of transfers to move to the same orbit with Santa (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {string} Total number of orbits (part 1) or the minimum number of transfers to move to the same orbit with Santa (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let centerOfMass = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      // Find total number of orbits
      if (part == 1) {
        let totalNumberOfOrbits = 0;
        let calculateNumberOfOrbits = (object, level) => level + object.children.reduce((acc, child) => acc + calculateNumberOfOrbits(child, level + 1), 0);
        totalNumberOfOrbits = calculateNumberOfOrbits(centerOfMass, 0);

        if (visualization) {
          let print = (object, level) => {
            if (level > 0)
              visConsole.addLine(`${object.name} orbit${object.name == "YOU" ? "" : "s"} ${level} object${level == 1 ? "" : "s"}`);
            object.children.forEach(child => print(child, level + 1))
          };

          print(centerOfMass, 0);
        }

        return totalNumberOfOrbits;
      }

      // Find the minimum number of transfers to move to the same orbit with Santa
      else {
        let findAllObjects = object => [object, ...object.children.map(e => findAllObjects(e)).flat()];
        let allObjects = findAllObjects(centerOfMass);
        
        let you = allObjects.find(e => e.name == "YOU");
        if (you == undefined)
          throw new Error("Object YOU not found");
        let santa = allObjects.find(e => e.name == "SAN");
        if (santa == undefined)
          throw new Error("Object SAN not found");

        let yourParents = [];
        for (let object = you.parent; object != null; object = object.parent)
          yourParents.push(object);
        let santaParents = [];
        for (let object = santa.parent; object != null; object = object.parent)
          santaParents.push(object);

        let yourCommonParentIndex = yourParents.findIndex(e => santaParents.indexOf(e) >= 0);
        if (yourCommonParentIndex < 0)
          throw new Error("Solution not found");
        let santaCommonParentIndex = santaParents.findIndex(e => e == yourParents[yourCommonParentIndex]);

        if (visualization) {
          visConsole.addLine(`YOU orbit ${yourParents[0].name}.`)
          visConsole.addLine(`SAN orbits ${santaParents[0].name}.`)
          let transfers = [...yourParents.slice(0, yourCommonParentIndex + 1), ...santaParents.slice(0, santaCommonParentIndex).reverse()];
          visConsole.addLine(`Transfers: ${transfers.map(e => e.name).join(" -> ")}.`);
        }

        return yourCommonParentIndex + santaCommonParentIndex;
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
 * Puzzle object class.
 */
class Object {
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
     * Parent.
     * @type {Object}
     */
    this.parent = null;
    /**
     * Children.
     * @type {Object[]}
     */
    this.children = [];
  }
}