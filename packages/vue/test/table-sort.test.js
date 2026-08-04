/**
 * Column sorting in the shared runtime, which is what the paths with no
 * component layer under them get.
 *
 * The Vue DataTable sorts client side and keeps aria-sort on the column it
 * sorted by. The static, raw-PHP and Blade paths render the same button with
 * the same class and had nothing behind it, so the control looked identical to
 * the working one and did nothing when pressed. The docs describe sorting as
 * something the table does, without qualifying which path you are on, so the
 * button was promising a documented feature it could not deliver.
 *
 * This lives in the Vue package for the same reason the sprite tests do: Vue
 * imports the exact runtime module every other consumer loads, and jsdom gives
 * it a real DOM to assert against. The other three paths have no way to run an
 * assertion at all.
 *
 * The markup below is copied from the static template rather than written for
 * the test, including the row header in the first cell, because indexing cells
 * is where this is most likely to go wrong.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { init } from '@waynestate/wayne-ui-css/theme'

const TABLE = `
  <table class="wsu-table">
    <caption>Available courses for Winter 2027</caption>
    <thead>
      <tr>
        <th scope="col"><button class="wsu-table__sort" type="button">Course
          <svg class="wsu-icon" aria-hidden="true"><use href="#wsu-arrow-up-down"/></svg></button></th>
        <th scope="col">Title</th>
        <th scope="col"><button class="wsu-table__sort" type="button">Credits
          <svg class="wsu-icon" aria-hidden="true"><use href="#wsu-arrow-up-down"/></svg></button></th>
      </tr>
    </thead>
    <tbody>
      <tr><th scope="row">CSC 2110</th><td>Computer Science I</td><td>4</td></tr>
      <tr><th scope="row">CSC 10100</th><td>Problem Solving</td><td>10</td></tr>
      <tr><th scope="row">CSC 1500</th><td>Discrete Structures</td><td>2</td></tr>
    </tbody>
  </table>`

const headers = () => [...document.querySelectorAll('th[scope=col]')]
const buttons = () => [...document.querySelectorAll('.wsu-table__sort')]
const column = (i) => [...document.querySelector('tbody').rows].map((r) => r.cells[i].textContent.trim())
const sortStates = () => headers().map((h) => h.getAttribute('aria-sort'))
const hint = (i) => buttons()[i].querySelector('.wsu-sr-only').textContent

describe('table sorting in the shared runtime', () => {
  beforeEach(() => {
    document.body.innerHTML = TABLE
    init(document)
  })

  it('declares every sortable column, so none of them reads as unsortable', () => {
    // A column with no aria-sort at all announces "not sortable" rather than
    // "sortable, not currently sorted", which is a different thing.
    expect(sortStates()).toEqual(['none', null, 'none'])
    expect(hint(0)).toBe('Sort by Course')
  })

  it('sorts on the first press and reverses on the second', () => {
    buttons()[0].click()
    expect(column(0)).toEqual(['CSC 1500', 'CSC 2110', 'CSC 10100'])
    expect(sortStates()).toEqual(['ascending', null, 'none'])

    buttons()[0].click()
    expect(column(0)).toEqual(['CSC 10100', 'CSC 2110', 'CSC 1500'])
    expect(sortStates()).toEqual(['descending', null, 'none'])
  })

  it('orders course numbers the way a reader does, not the way a string sort does', () => {
    // Lexically "CSC 10100" precedes "CSC 2110", which is the wrong answer and
    // the one a naive comparator gives.
    buttons()[0].click()
    expect(column(0)).toEqual(['CSC 1500', 'CSC 2110', 'CSC 10100'])
  })

  it('sorts a numeric column as numbers', () => {
    buttons()[1].click()
    expect(column(2)).toEqual(['2', '4', '10'])
  })

  it('never lets two columns claim to be sorted at once', () => {
    buttons()[0].click()
    buttons()[1].click()
    expect(sortStates()).toEqual(['none', null, 'ascending'])
    // The abandoned column has to drop its spoken state too, or it keeps
    // describing a sort that is no longer in effect.
    expect(hint(0)).toBe('Sort by Course')
  })

  it('tells a screen reader what pressing again will do', () => {
    buttons()[0].click()
    expect(hint(0)).toBe('Sorted by Course ascending. Activate to sort descending.')
    buttons()[0].click()
    expect(hint(0)).toBe('Sorted by Course descending. Activate to sort ascending.')
  })

  it('moves the existing rows rather than rebuilding them', () => {
    // Rebuilding from markup would drop anything bound to a row, which is how
    // a sort silently breaks the handlers on the rows it sorted.
    const first = document.querySelector('tbody').rows[0]
    buttons()[0].click()
    expect([...document.querySelector('tbody').rows]).toContain(first)
  })

  it('leaves a table alone when a component layer says it owns the sorting', () => {
    // The Vue DataTable binds its own click. Binding here as well put two
    // handlers on one button, and they cancelled out: the first press did
    // nothing and every press after sorted backwards.
    document.body.innerHTML = TABLE.replace('class="wsu-table"', 'class="wsu-table" data-wsu-sort="component"')
    init(document)

    const button = document.querySelector('.wsu-table__sort')
    expect(button.dataset.wsuSortBound).toBeUndefined()
    expect(document.querySelector('th[scope=col]').getAttribute('aria-sort')).toBeNull()

    button.click()
    expect(column(0)).toEqual(['CSC 2110', 'CSC 10100', 'CSC 1500'])
  })

  it('binds once, so a second init does not sort twice per press', () => {
    init(document)
    buttons()[0].click()
    expect(column(0)).toEqual(['CSC 1500', 'CSC 2110', 'CSC 10100'])
  })
})
