import BigNumber from 'bignumber.js'
import QtiEvaluationException from '@/components/qti/exceptions/QtiEvaluationException'
import { RecordField } from '@/shared/helpers/RecordField'


/**
 * @description Qti Processing class
 *
 */
export default class QtiProcessing {

  QTI_RESPONSE_RULES () {
    return [
      'qti-response-processing-fragment',
      'qti-response-condition',
      'qti-set-outcome-value',
      'qti-lookup-outcome-value',
      'qti-get-outcome-value',
      'qti-exit-response'
      // TODO: handle include
    ]
  }

  QTI_TEMPLATE_RULES () {
    return [
      'qti-set-template-value',
      'qti-exit-template',
      'qti-template-condition',
      'qti-set-default-value',
      'qti-set-correct-response',
      'qti-template-constraint'
    ]
  }

  QTI_EXPRESSIONS () {
    return [
      'qti-base-value',
      'qti-variable',
      'qti-correct',
      'qti-default',
      'qti-is-null',
      'qti-null',
      'qti-and',
      'qti-or',
      'qti-not',
      'qti-match',
      'qti-map-response',
      'qti-member',
      'qti-subtract',
      'qti-sum',
      'qti-random',
      'qti-random-float',
      'qti-random-integer',
      'qti-index',
      'qti-integer-divide',
      'qti-integer-modulus',
      'qti-integer-to-float',
      'qti-equal',
      'qti-equal-rounded',
      'qti-field-value',
      'qti-multiple',
      'qti-ordered',
      'qti-map-response-point',
      'qti-product',
      'qti-delete',
      'qti-string-match',
      'qti-pattern-match',
      'qti-substring',
      'qti-round',
      'qti-round-to',
      'qti-truncate',
      'qti-divide',
      'qti-gt',
      'qti-gte',
      'qti-lt',
      'qti-lte',
      'qti-max',
      'qti-min',
      'qti-custom-operator',
      'qti-math-operator',
      'qti-math-constant',
      'qti-repeat',
      'qti-gcd',
      'qti-lcm',
      'qti-stats-operator',
      'qti-power',
      'qti-any-n',
      'qti-inside',
      'qti-contains',
      'qti-container-size'
    ]
  }

  /**
   * @constructor QtiProcessing
   */
  constructor () {
  }

  isExpressionNode (nodeName) {
    return (this.QTI_EXPRESSIONS().includes(nodeName))
  }

  isResponseRuleNode (nodeName) {
    return (this.QTI_RESPONSE_RULES().includes(nodeName))
  }

  isTemplateRuleNode (nodeName) {
    return (this.QTI_TEMPLATE_RULES().includes(nodeName))
  }

  nullValue () {
    return null
  }

  isNullValue (v) {
    return ((typeof v === 'undefined') || (v === null))
  }

  isBaseTypeNumeric (baseType) {
    return ((baseType === 'float') || (baseType === 'integer'))
  }

  isSingleValuesMatch (baseType, firstValue, secondValue) {
    if (this.isBaseTypeNumeric(baseType)) {
      let firstNumber = new BigNumber(firstValue)
      let secondNumber = new BigNumber(secondValue)
      return (firstNumber.comparedTo(secondNumber) == 0)
    }
    return (firstValue === secondValue)
  }

  isMultipleValuesMatch (baseType, firstValue, secondValue) {
    // derived from stackoverflow issue: https://stackoverflow.com/questions/6229197/how-to-know-if-two-arrays-have-the-same-values
    if (!Array.isArray(firstValue) || !Array.isArray(secondValue) || firstValue.length !== secondValue.length) {
      return false
    }

    // .concat() to not mutate arguments
    const arr1 = firstValue.concat().sort()
    const arr2 = secondValue.concat().sort()

    if (!this.isBaseTypeNumeric(baseType)) {
      for (let i = 0; i < arr1.length; i++) {
        if (arr1[i] !== arr2[i]) {
          return false
        }
      }
    } else {
      // numeric ... so we need to be more precise
      for (let i = 0; i < arr1.length; i++) {
        if (!this.isSingleValuesMatch(baseType, arr1[i], arr2[i])) {
          return false
        }
      }
    }
    return true
  }

  isOrderedValuesMatch (baseType, arr1, arr2) {
    // derived from stackoverflow issue: https://stackoverflow.com/questions/6229197/how-to-know-if-two-arrays-have-the-same-values
    if (!Array.isArray(arr1) || !Array.isArray(arr2) || arr1.length !== arr2.length) {
      return false
    }

    if (!this.isBaseTypeNumeric(baseType)) {
      for (let i = 0; i < arr1.length; i++) {
        if (arr1[i] !== arr2[i]) {
          return false
        }
      }
    } else {
      // numeric ... so we need to be more precise
      for (let i = 0; i < arr1.length; i++) {
        if (!this.isSingleValuesMatch(baseType, arr1[i], arr2[i])) {
          return false
        }
      }
    }
    return true
  }

  /**
   * For Unordered arrays (cardinality=multiple) the values are compared without regard 
   * for ordering, for example, [A,B,C] contains [C,A].  Note that [A,B,C] does not 
   * contain [B,B] but that [A,B,B,C] does.
   * @param {Array} arr1 first unordered array
   * @param {Array} arr2 second unordered array
   * @returns boolean
   */
  isMultipleValuesContains (arr1, arr2) {
    if (!Array.isArray(arr1) || !Array.isArray(arr2)) {
      return false
    }

    if ((arr1.length === 0) || (arr2.length === 0)) {
      return false
    }

    for (let i = 0; i < arr2.length; i++) {
      const key = arr2[i]
      const c2 = this.countOccurrences(arr2, key)
      const c1 = this.countOccurrences(arr1, key)
      if (c2 > c1) return false
    }

    return true
  }
  
  countOccurrences (arr, key) {
    let count = 0
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] === key) count++
    }
    return count
  }

  /**
   * For Ordered arrays (cardinality=ordered) the second sub-expression must be a 
   * strict sub-sequence within the first. In other words, [A,B,C] does not 
   * contain [C,A] but it does contain [B,C].
   * @param {Array} arr1 first ordered array
   * @param {Array} arr2 second ordered array
   * @returns boolean
   */
  isOrderedValuesContains (arr1, arr2) {
    if (!Array.isArray(arr1) || !Array.isArray(arr2)) {
      return false
    }

    if ((arr1.length === 0) || (arr2.length === 0)) {
      return false
    }

    for (let i = 0; i < arr1.length; i++) {
      if (arr2[0] === arr1[i]) {
        let found = true
        for (let j = 1; j < arr2.length; j++) {
          // Bail if we are off the end of arr1
          if ((i + j) >= arr1.length) return false

          if (arr2[j] !== arr1[i + j]) {
            found = false
            break
          }
        }

        if (found) return true
      }
    }

    return false
  }

  mapResponse (declaration) {
    if (this.isNullValue(declaration.value)) {
      return declaration.mapping.getDefaultValue()
    }

    const mapping = declaration.mapping.getValue()
    const len = mapping.length

    if (declaration.cardinality === 'single') {

      // Coerce source numeric to string
      let sourceValue = (this.isBaseTypeNumeric(declaration.baseType) ? new BigNumber(declaration.value).toString() : declaration.value)

      for (let i = 0; i < len; i++) {
        const mapEntry = mapping[i]
        if (this.isSingleValuesMatch(
          'string',
          (mapEntry.caseSensitive ? mapEntry.mapKey : mapEntry.mapKey.toLowerCase()),
          (mapEntry.caseSensitive ? sourceValue : sourceValue.toLowerCase()))) {
          // Apply mapping constraints to our mappedValue and bail.
          return declaration.mapping.applyConstraints(new BigNumber(mapEntry.mappedValue))
        }
      }

    } else if ((declaration.cardinality === 'multiple') || (declaration.cardinality === 'ordered')) {
      // Init a running total
      let sum = new BigNumber(0)
      let containerValues = declaration.value

      // Coerce source numerics to strings
      if (this.isBaseTypeNumeric(declaration.baseType)) {
        for (let i = 0; i < containerValues.length; i++) {
          if (containerValues[i] !== null) {
            containerValues[i] = new BigNumber(containerValues[i]).toString()
          }
        }
      }

      // If a container contains multiple instances of the same value then that value is counted once only.
      // Remove duplicate values.
      containerValues = this.mappingEliminateNullsAndDuplicates(containerValues)

      // Iterate through the keys and the containerValues.
      // When we find a match, augment running total with the associated mappedValue.
      for (let i = 0; i < len; i++) {
        const mapEntry = mapping[i]
        for (let j = 0; j < containerValues.length; j++) {
          if (this.isSingleValuesMatch(
            'string',
            (mapEntry.caseSensitive ? mapEntry.mapKey : mapEntry.mapKey.toLowerCase()),
            (mapEntry.caseSensitive ? containerValues[j] : containerValues[j].toLowerCase()))) {
            sum = sum.plus(mapEntry.mappedValue)
          }
        }
      }
      // Apply mapping constraints to our final sum
      return declaration.mapping.applyConstraints(sum)
    } // end cardinality=multiple

    // No key matches, bail with defaultValue
    return declaration.mapping.getDefaultValue()
  } // end mapResponseValues

  mappingEliminateNullsAndDuplicates (arr) {
    let len = arr.length
    let result = []
    let obj = {}

    for (let i = 0; i < len; i++) {
      if (arr[i] !== null) {
        obj[arr[i]] = 0
      }
    }
    for (let o in obj) {
      result.push(o)
    }
    return result
  }

  mapValueFromLookupTable (declaration, value) {
    if (this.isNullValue(declaration.lookupTable)) {
      return this.nullValue()
    }
    if (this.isNullValue(value)) {
      return declaration.lookupTable.getDefaultValue()
    }

    const lookupTable = declaration.lookupTable.getValue()
    const lookupTableType = declaration.lookupTable.getTableType()
    // Set up our incoming value to be a BigNumber
    value = new BigNumber(value)

    if (lookupTableType === 'interpolation') {
      // sort ascending by sourceValue
      lookupTable.sort(function (a, b) {
        return a.sourceValue - b.sourceValue
      })

      for (let i = 0; i < lookupTable.length; i++) {
        let entry = lookupTable[i]
        const sourceValue = new BigNumber(entry.sourceValue)
        if ((value.comparedTo(sourceValue) < 0) || (entry.includeBoundary && (value.comparedTo(sourceValue) === 0))) {
          return entry.targetValue
        }
      }
    } else if (lookupTableType === 'match') {
      value = new BigNumber(value)
      for (let i = 0; i < lookupTable.length; i++) {
        let entry = lookupTable[i]
        const sourceValue = new BigNumber(entry.sourceValue)
        if (value.comparedTo(sourceValue) === 0) {
          return entry.targetValue
        }
      }
    }

    // No table matches, bail with defaultValue - which may be null
    return declaration.lookupTable.getDefaultValue()
  }

  /**
   * This expression looks up the value of a response variable that must be of base-type point, 
   * and transforms it using the associated qti-area-mapping.
   * @param {Object} declaration 
   * @returns {Number} constrained mapped value
   */
  mapResponsePoint (declaration) {
    if (this.isNullValue(declaration.value)) {
      return declaration.areaMapping.getDefaultValue()
    }

    const areaMapEntries = declaration.areaMapping.getValue()
    const len = areaMapEntries.length

    /*
     * The transformation is similar to mapResponse except that
     * the points are tested against each area in turn. When
     * mapping containers each area can be mapped once only. For
     * example, if the candidate identified two points that both
     * fall in the same area then the mappedValue is still added
     * to the calculated total just once.
     */

    if (declaration.cardinality === 'single') {

      let point = this.toPointObject(declaration.value)

      for (let i = 0; i < len; i++) {
        const areaMapEntry = areaMapEntries[i]
        if (this.isPointInside(areaMapEntry.mapShape, areaMapEntry.mapCoords, point)) {
          // Apply mapping constraints to our mappedValue and bail.
          return declaration.areaMapping.applyConstraints(new BigNumber(areaMapEntry.mappedValue))
        }
      }

    } else if (declaration.cardinality === 'multiple') {
      
      // Init a running total
      let sum = new BigNumber(0)
      // sourceValues is array with format ["x1 y1", "x2 y2", ... "xn yn"]
      let sourceValues = declaration.value
      // Clone sourceValues
      let values = Array.from(sourceValues)

      for (let i = 0; i < len; i++) {
        const areaMapEntry = areaMapEntries[i]
        let isMappingUnused = true
        for (let j = 0; j < sourceValues.length; j++) {

          let point = this.toPointObject(sourceValues[j])

          if (this.isPointInside(areaMapEntry.mapShape, areaMapEntry.mapCoords, point)) {
            if (isMappingUnused) {
              sum = sum.plus(areaMapEntry.mappedValue)
              isMappingUnused = false
            }
            // Remove the point from the cloned list of points
            const pointIndex = values.indexOf(sourceValues[j])
            if (pointIndex > -1) values.splice(pointIndex, 1)
          }
        }
      }

      sum = sum.plus(new BigNumber(declaration.areaMapping.getDefaultValue()).times(values.length))
      return declaration.areaMapping.applyConstraints(sum)
    } // end cardinality=multiple

    // No key matches, bail with defaultValue
    return declaration.areaMapping.getDefaultValue()
  } // end mapResponsePoint

  /**
   * @description Convert a QTI point value (a string "x y") to an object.
   * @param {String} pointString 
   * @returns {Object} { x: <numeric x value>, y: <numeric y value> }
   */
  toPointObject (pointString) {
    if (pointString === null) return null
    if (typeof pointString !== 'string') return null

    const parts = pointString.split(' ')
    if (parts.length != 2) return null
    const x = new BigNumber(parts[0]).toNumber()
    const y = new BigNumber(parts[1]).toNumber()
    return { x: x, y: y }
  }

  /**
   * @description Randomize array in-place using Durstenfeld shuffle algorithm
   * Algorithm runtime is O(n).
   * Note that the shuffle is done in-place so if you don't want to modify the original array,
   * first make a copy of it with .slice(0).
   */
  shuffleArray (array) {
    for (let i = array.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1))
      let temp = array[i]
      array[i] = array[j]
      array[j] = temp
    }
  }

  /**
   * @description Randomize array in-place using Durstenfeld shuffle algorithm with Fixed elements
   * Algorithm runtime is O(n).
   * Note that the shuffle is done in-place so if you don't want to modify the original array,
   * first make a copy of it with .slice(0).
   */
  shuffleArrayFixed (array) {
    for (let i = array.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1))

      // skip shuffling of fixed elements
      // requires array elements to be objects with a fixed attribute.
      if (array[i].fixed || array[j].fixed) {
        continue
      }

      let temp = array[i]
      array[i] = array[j]
      array[j] = temp
    }
  }

  generalizedLcm (arrLength, arr) {
    let value = arr[0]

    for (let i = 1; i < arrLength; i++) {
      // If any value is 0, the result is 0
      if ((value === 0) || (arr[i] === 0)) {
        return 0
      }
      value = this.lcm(value, arr[i])
    }

    return value
  }

  lcm (a, b) {
    return (new BigNumber(a).multipliedBy(b).dividedBy(this.gcd(a, b)).toNumber())
  }

  generalizedGcd (arrLength, arr) {
    let value = arr[0]

    for (let i = 1; i < arrLength; i++) {
      value = this.gcd(value, arr[i])
    }

    return value
  }

  gcd (a, b) {
    b = new BigNumber(b)
    if (b.isZero()) {
      return a
    }

    return this.gcd(b.toNumber(), new BigNumber(a).modulo(b).toNumber())
  }

  getParametersFromDefinition (definition) {
    let params = new Map()

    if (typeof definition === 'undefined') return params
    definition = definition.trim()
    if (definition.length === 0) return params

    // Each key value pair is delimited by  a triple bar
    let pairs = definition.split('|||')

    for (let i = 0; i < pairs.length; i++) {
      // Each key is separated from its value by an "="
      const pair = pairs[i].split('=')
      // If there are inner key value pairs then they are separated by &equals; entity
      params.set(pair[0], (pair.length < 2) ? '' : pair[1].replaceAll('&equals;', '='))
    }

    return params
  }

  /**
   * @description Calculate the number of words in a string.
   * @param {String} s
   * @return {Integer} words
   */
  computeWordCount (s) {
    // Match on any sequence of non-whitespace characters
    const words = s.match(/\S+/g)
    return (words === null) ? 0 : words.length
  }

  /**
   * @description Utility method to determine where or not a given Point object
   * is within a shape container defined by a shape type and the boundary coordinates.
   * @param {String} shape { circle | default | ellipse | poly | rect }
   * @param {Array} coords
   * @param {Object} point { x: x, y: y }
   * @return {Boolean} true | false
   */
  isPointInside (shape, coords, point) {

    const CIRCLE = {
      COORDS_LENGTH: 3,
      CENTER_X: 0,
      CENTER_Y: 1,
      RADIUS: 2,

      isInside (coords, point) {
        const x = Math.pow(point.x - coords[this.CENTER_X], 2)
        const y = Math.pow(point.y - coords[this.CENTER_Y], 2)
        return x + y <= Math.pow(coords[this.RADIUS], 2)
      }
    }

    const RECT = {
      COORDS_LENGTH: 4,
      LEFT_X: 0,
      TOP_Y: 1,
      RIGHT_X: 2,
      BOTTOM_Y: 3,

      isInside (coords, point) {
        return ((point.x >= coords[this.LEFT_X]) &&
                (point.x <= coords[this.RIGHT_X]) &&
                (point.y >= coords[this.TOP_Y]) &&
                (point.y <= coords[this.BOTTOM_Y]))

      }
    }

    const POLY = {
      MINIMUM_COORDS_LENGTH: 6,
      LEFT_X: 0,
      TOP_Y: 1,
      RIGHT_X: 2,
      BOTTOM_Y: 3,

      isInside (coords, point) {
        // If the last point of poly is not the same like first one append it.
        let co = coords

        if ((co[0] != co[co.length - 2]) || (co[1] != co[co.length - 1])) {
          // copy the array
          let newCoords = co
          // append 
          newCoords.push(co[0])
          newCoords.push(co[1])
          co = newCoords
        }
        
        // Sum the signed angles formed at the point (B) by each edge's endpoints (A, C).
        // // If the sum is near zero, the point is outside; if not, it's inside.

        // Sum of all signed angles (ABC).
        let sum = new BigNumber(0)
        
        // Tested point. Second vertex (B).
        const bx = new BigNumber(point.x).integerValue()
        const by = new BigNumber(point.y).integerValue()

        for (let i = 0; i < co.length - 3; i += 2) {
          // First vertex (A).
          const ax = new BigNumber(co[i]).integerValue()
          const ay = new BigNumber(co[i + 1]).integerValue()
          // Third vertex (B).
          const cx = new BigNumber(co[i + 2]).integerValue()
          const cy = new BigNumber(co[i + 3]).integerValue()

          // Distance between B and C.
          const a = (bx.minus(cx).pow(2).plus(by.minus(cy).pow(2))).sqrt()
          //const a = Math.sqrt(Math.pow(bx - cx, 2) + Math.pow(by - cy, 2))
          // Distance between C and A.
          const b = (cx.minus(ax).pow(2).plus(cy.minus(ay).pow(2))).sqrt()
          //const b = Math.sqrt(Math.pow(cx - ax, 2) + Math.pow(cy - ay, 2))
          // Distance between a and B.
          const c = (ax.minus(bx).pow(2).plus(ay.minus(by).pow(2))).sqrt()
          //const c = Math.sqrt(Math.pow(ax - bx, 2) + Math.pow(ay - by, 2))

          // Computes angle ABC.
          const angle = new BigNumber(Math.acos((Math.pow(a.toNumber(), 2) - Math.pow(b.toNumber(), 2) + Math.pow(c.toNumber(), 2)) /
                  (2 * a.toNumber() * c.toNumber())) * 180 / Math.PI)
          // Orientation of angle. Positive: counter clockwise. Negative: clockwise.
          const s1 = (cx.minus(bx)).times(by.minus(ay))
          const s2 = (cy.minus(by)).times(bx.minus(ax))
          const sign = s1.minus(s2)
          //const sign = (cx - bx) * (by - ay) - (cy - by) * (bx - ax)

          // If tested point (B) is same like first (A) or third (B) vertex, computed angle is NaN.
          if (angle.isNaN()) {
              return true
          }

          // Adds/removes computed angle to/from sum.
          if (sign.gte(new BigNumber(0))) {
            sum = sum.plus(angle)
          } else {
            sum = sum.minus(angle)
          }
        }

        let bigDecimal = new BigNumber(sum)
        // Rounds sum because of inaccuracy in computation.
        bigDecimal = bigDecimal.dp(6, BigNumber.ROUND_HALF_UP)

        // If and only if sum is zero, point is outside of polygon.
        return !bigDecimal.isZero()
      }
    }

    if (shape === 'circle') {
      return CIRCLE.isInside(coords, point)
    }
    if (shape === 'rect') {
      return RECT.isInside(coords, point)
    }
    if (shape === 'poly') {
      return POLY.isInside(coords, point)
    }
    if (shape === 'default') {
      return true
    }
    if (shape === 'ellipse') {
      // This should have been flagged as unsupported during validation.
      return false
    }
  }

  /**
   * @description Convert a variable value to a PCI json representation.
   *              The json definition may be found at
   *              https://www.imsglobal.org/spec/qti/v3p0/impl#h.1mc9puik2ft6
   * @param {*} value 
   * @param {*} baseType 
   * @param {*} cardinality
   * @returns JSON Object
   */
  valueToPciJson (value, baseType, cardinality, variableIdentifier='') {
    if (cardinality === 'single') {
      if (value === null) return { "base": null }
      return { "base": this.baseValueToPciJson(value, baseType) }
    }

    if ((cardinality === 'multiple') || (cardinality === 'ordered')) {
      if (value === null) return { "list": null }
      return { "list": this.baseValueToPciJson(value, baseType) }
    }

    if (cardinality === 'record') {
      if (value === null) return { "record": null }
      return { "record": this.recordValueToPciJson(value, variableIdentifier) }
    }
    
    // How did we get here?  Return null.
    return { "base": null }
  }

  /**
   * @description Builds a PCI-compliant object representation
   *              of a value according to its baseType.
   * @param {*} value
   * @param {String} baseType
   * @returns {Object} { "<baseType>": value }
   */
  baseValueToPciJson (value, baseType) {
    let result = {}
    switch (baseType) {
      case 'string':
      case 'identifier':
      case 'integer':
      case 'float':
      case 'duration':
      case 'boolean':
      case 'uri':
      case 'file':
        result[baseType] = value
        return result

      case 'point':
        result[baseType] = (value) => value.split(' ').map(Number)
        return result

      case 'directedPair':
      case 'pair':
        result[baseType] = value.split(' ')
        return result

      case 'intOrIdentifier':
        // These are unsupported in QTI 3 Player as of 3/9/2023
        result[baseType] = null
        return result

      default:
        // What else is there?
        result[baseType] = null
        return result
    }
  }

  /**
   * @description Builds a PCI "Record" Json representation of the value.
   * @param {Map} value - Map of record field value objects in the record.
   * @param {String} variableIdentifier - used for special handling of QTI_CONTEXT.
   * @returns {Array} [
   *   { name: "fieldIdentifier1", base: { fieldIdentifier1_baseValue } }, 
   *   { name: "fieldIdentifier2", base: { fieldIdentifier2_baseValue } },
   *   ...
   * ]
   */
  recordValueToPciJson (value, variableIdentifier) {
    let result = []

    for (const [k, fieldValue] of value.entries()) {
      // Always create a field if the value is NOT null.
      if (fieldValue.value !== null) {
        result.push({
          "name": k, 
          "base": this.baseValueToPciJson(fieldValue.value, fieldValue.baseType)
        })
        continue
      }

      // Special handling of 3 fields in QTI_CONTEXT.
      // Create JSON fields even if they have null values.
      if ((variableIdentifier === 'QTI_CONTEXT') && 
          ((k === 'candidateIdentifier') || 
           (k === 'environmentIdentifier') || 
           (k === 'testIdentifier'))) {
        result.push({
          "name": k, 
          "base": this.baseValueToPciJson(fieldValue.value, fieldValue.baseType)
        })
      }
    }

    return result
  }

  /**
   * Transform an interaction's response into a proper QTI response
   * @param {Object} interaction 
   * @returns response - a proper QTI response
   */
  processInteractionResponse (interaction, responseVariable) {
    return (interaction.interactionType === 'PortableCustom')
              ? this.getValueFromPciJson(interaction.node.getResponse(), responseVariable)
              : interaction.node.getResponse()
  }

  /**
   * @description Convert a PCI-compliant json value to a native QTI value.
   * 
   * @param {Object} value - A PCI Type Definition-compliant value that follows 
   * the PCI Type Definition Specification 
   * https://www.imsglobal.org/spec/pci/v1p0#baseTypes
   * 
   * @param {Object} variable - A Response Variable definition which 
   * follows the following schema, which includes baseType, cardinality,
   * and defaultValue definitions.  In the case of a record, baseType 
   * will be null, and the value + defaultValue will be a Map of field 
   * definitions.
   * 
   * {
   *   identifier: 'RESPONSE',
   *   baseType: 'float',
   *   cardinality: 'single',
   *   value: 0,
   *   defaultValue: 0
   * }
   * 
   * @returns Native QTI value
   */
  getValueFromPciJson (value, variable) {
    console.log('[GetValueFromPciJson][Value]',value, variable)
    if ((value === null) || (typeof variable === 'undefined')) return this.nullValue()

    try {
      // Must be an Object.
      if (typeof value !== 'object') {
        throw new QtiEvaluationException(`Improper value encoding.  Must be an Object.`)
      }

      // In JavaScript, Arrays are also Objects.  Make sure it's not an Array.
      if (Array.isArray(value)) {
        throw new QtiEvaluationException(`Improper value encoding.  Found Array.  Must be an Object.`)
      }

      // It's a proper Object.  Transform it.
      if (value['base'] !== undefined) {
        if (variable.cardinality === 'single') {
          // It's a single cardinality primitive
          return this.baseValueFromPciJson(value.base, variable.baseType, true)
        }
        throw new QtiEvaluationException(`Inconsistent value cardinality [base] for this variable.  Variable must be single cardinality.`)
      }

      if (value['list'] !== undefined) {
        // Variable must be multiple or ordered
        if ((variable.cardinality === 'multiple') || (variable.cardinality === 'ordered')) {
          return this.baseValueFromPciJson(value.list, variable.baseType, false)
        }
        throw new QtiEvaluationException(`Inconsistent value cardinality [list] for this variable.  Variable must be multiple or ordered cardinality.`)
      }

      if (value['record'] !== undefined) {
        if (variable.cardinality === 'record') {
          return (value.record === null)
            ? this.nullValue()
            : this.recordValueFromPciJson(value.record, variable)
        }
        throw new QtiEvaluationException(`Inconsistent value cardinality [record] for this variable.  Variable must be record cardinality.`)
      }
    
      throw new QtiEvaluationException(`Improper value encoding.  Must be one of "base", "list", "record".`)
    } catch ({ name, message }) {
      console.log('[PciDecodingException][ValueFromJson] ', message)
      return this.nullValue()
    }
  }

  baseValueFromPciJson (value, baseType, isSingleCardinality) {
    if (value === null) return this.nullValue()

    try {
      // Must be an Object.
      if (typeof value !== 'object') {
        throw new QtiEvaluationException(`Invalid value. Must be an Object.`)
      }

      // In JavaScript, Arrays are also Objects.  Make sure it's not an Array.
      if (Array.isArray(value)) {
        throw new QtiEvaluationException(`Invalid value. Found Array. Must be an Object.`)
      }

      if (value[baseType] !== undefined) {
        // Special handling for point, directedPair, pair.
        if ((baseType === 'point') || (baseType === 'directedPair') || (baseType === 'pair')) {

          // Should be an array
          if (!Array.isArray(value[baseType])) {
            throw new QtiEvaluationException(`Invalid value. For baseType "${baseType}", must be an Array`)
          }

          // Single
          // For point, directedPair, pair, this is an array of pairs 
          // with 2 elements
          // e.g., [1,5] or ["a","b"]
          if (isSingleCardinality) {
            if (value[baseType].length !== 2) {
              throw new QtiEvaluationException(`Invalid value. For baseType "${baseType}", Array must have 2 elements`)
            }
            // Combine the two elements, space-separated
            return `${value[baseType][0]} ${value[baseType][1]}`
          }

          // Multiple or Ordered
          // For point, directedPair, pair, this is an array of pairs, where 
          // each pair is an array with 2 elements
          // e.g., [[1,5],[0,2],[-1,0]] or [["a","b"],["a","c"],["b","a"]]
          let result = []
          value[baseType].forEach(pair => {
            if (pair.length !== 2) {
              throw new QtiEvaluationException(`Invalid value. For baseType "${baseType}", Array must have 2 elements`)
            }
            // Combine the two elements, space-separated
            result.push(`${pair[0]} ${pair[1]}`)        
          })
          return result
        }

        // Just return the value
        return value[baseType]
      }

      throw new QtiEvaluationException(`Value does not have the required base-type. Expecting ${baseType}.`)
    
    } catch ({ name, message }) {
      console.log('[PciDecodingException][BaseValueFromJson] ', message, value)
      return this.nullValue()
    }
  }
  
  recordValueFromPciJson (value, variable) {
    try {
      // Try to get the variable's field definition.
      let recordFieldMap = this.getRecordVariableFieldDefinition(variable)

      // If recordFieldMap is not found, what should we do?
      //
      // Note: It turns out that empty Record Definitions are not uncommon in
      // Response Variables - especially in TAO.  In this case (an empty record definition), 
      // a Custom Interaction or a PCI may define the record's fields.
      //if (recordFieldMap === null) {
      //  throw new QtiEvaluationException(`Unable to retrieve ${variable.identifier} record field definition.`)
      //}

      if (typeof value !== 'object') {
        throw new QtiEvaluationException(`Improper record value encoding.  Must be an Array.`)
      }
  
      if (!Array.isArray(value)) {
        throw new QtiEvaluationException(`Improper record value encoding.  Must be an Array.`)
      }

      const valueMap = new Map()
      for (let i=0; i<value.length; i++) {
        if ((value[i].name !== undefined) && (value[i].base !== undefined) && (value[i].base !== null)) {
          // eslint-disable-next-line no-unused-vars
          for (const [baseType, val] of Object.entries(value[i].base)) {
            // Record fields are always single cardinality
            const fieldValue = this.baseValueFromPciJson(value[i].base, baseType, true)
            const recordField = new RecordField(value[i].name, baseType, fieldValue)
            valueMap.set(value[i].name, recordField)
          }
        }
      }

      // If there is a recordFieldMap from a qti-default-value, add the fields from the
      // default value that have not already been defined in the response value.
      if (recordFieldMap !== null) {
        for (let [fieldIdentifier, fieldDefinition] of recordFieldMap) {
          if (!valueMap.has(fieldIdentifier)) {
            // Add the record field
            valueMap.set(fieldIdentifier, fieldDefinition)
          }
        }
      }

      // A record with no fields is null.
      if (valueMap.size === 0) return null

      return valueMap

    } catch ({ name, message }) {
      console.log('[VariableDecodingException][RecordValueFromJson] ', message)
      return new Map()
    }
  }

  getRecordVariableFieldDefinition (variable) {
    if (variable == null) return null
    // Check defaultValue first
    if (variable.defaultValue !== null) return variable.defaultValue
    // 10/29/2026 - Discontinue checking correct response for record field definitions.
    // if (variable.correctResponse !== null) return variable.correctResponse
    // Empty record definition
    return null
  }

  base64ToBytes (base64) {
    const binString = atob(base64)
    return Uint8Array.from(binString, (m) => m.codePointAt(0))
  }

  bytesToBase64 (bytes) {
    const binString = Array.from(bytes, (byte) =>
      String.fromCodePoint(byte),
    ).join("")
    return btoa(binString)
  }

  /**
   * @description Utility method to base64-encode arbitrary bytes.
   * @param {*} bytes 
   * @returns base64-encoded string
   */
  encodeBytesToBase64 (bytes) {
    const textEncoder = new TextEncoder()
    return this.bytesToBase64(textEncoder.encode(bytes))
  }

  /**
   * @description Utility method to decode base64 bytes.
   * @param {*} base64 
   * @returns decoded string
   */
  decodeBase64ToBytes (base64) {
    const textDecoder = new TextDecoder()
    return textDecoder.decode(this.base64ToBytes(base64))
  }

}
