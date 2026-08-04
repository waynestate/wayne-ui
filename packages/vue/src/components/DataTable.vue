<script setup>
/**
 * A sortable data table.
 *
 * The accessibility of a table is almost entirely in its markup, so this
 * component's job is to make that markup impossible to get wrong:
 *
 *   - a <caption>, always. It names the table for anyone who lands on it out
 *     of context, and it is what the scroll region is labelled by.
 *   - `scope` on every header cell, and the first column as <th scope="row">,
 *     so a screen reader announces "CSC 2110, Credits, 4" instead of "4".
 *   - `aria-sort` on the sorted column. The arrow glyph is decorative; without
 *     aria-sort the sort state is conveyed by an icon alone.
 *   - the scroll wrapper is `tabindex="0"` with a role and a name, because a
 *     region that scrolls must be reachable by keyboard (2.1.1) and a bare
 *     tabindex with no role is an unnamed stop in the tab order.
 *
 * Sorting is in-component by default so the common case needs no wiring;
 * pass `manual` and listen for `sort` to sort on the server instead.
 */
import { computed, ref, useId } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({
  /**
   * `[{ key, label, sortable, sort }]`. `sort` is an optional comparator; the
   * default handles numbers and strings and sorts locale-aware.
   */
  columns: { type: Array, default: () => [] },
  rows: { type: Array, default: () => [] },
  /** Names the table. Required in practice: a table with no caption is a wall. */
  caption: { type: String, default: '' },
  zebra: { type: Boolean, default: true },
  /** Render the first column as a row header. Turn off for tables with no natural key. */
  rowHeader: { type: Boolean, default: true },
  /** Sort on the server: emit `sort` and render `rows` exactly as given. */
  manual: { type: Boolean, default: false },
  /** Initial sort, e.g. `{ key: 'course', direction: 'ascending' }`. */
  sort: { type: Object, default: null },
})

const emit = defineEmits(['sort'])

const captionId = useId()
const active = ref(props.sort ? { ...props.sort } : { key: '', direction: 'none' })

/** aria-sort takes `ascending`/`descending`/`none`, never a boolean. */
function ariaSort(column) {
  if (!column.sortable) return undefined
  return active.value.key === column.key ? active.value.direction : 'none'
}

function toggle(column) {
  const next =
    active.value.key === column.key && active.value.direction === 'ascending'
      ? 'descending'
      : 'ascending'
  active.value = { key: column.key, direction: next }
  emit('sort', { ...active.value })
}

const compare = (a, b) => {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a ?? '').localeCompare(String(b ?? ''), undefined, { numeric: true })
}

const sortedRows = computed(() => {
  if (props.manual || !active.value.key || active.value.direction === 'none') return props.rows

  const column = props.columns.find((c) => c.key === active.value.key)
  const direction = active.value.direction === 'descending' ? -1 : 1
  const comparator = column?.sort ?? compare

  // Copied before sorting: mutating a prop array in place would rewrite the
  // caller's data as a side effect of clicking a column header.
  return [...props.rows].sort(
    (a, b) => direction * comparator(a[active.value.key], b[active.value.key]),
  )
})

/**
 * Spoken description of what the button will do next. The arrow icon alone
 * conveys "sortable" but not "sorted ascending, activate to reverse".
 */
function sortHint(column) {
  if (active.value.key !== column.key) return `Sort by ${column.label}`
  return active.value.direction === 'ascending'
    ? `Sorted by ${column.label} ascending. Activate to sort descending.`
    : `Sorted by ${column.label} descending. Activate to sort ascending.`
}
</script>

<template>
  <div class="wsu-table-wrap" tabindex="0" role="region" :aria-labelledby="captionId">
    <!--
      This component sorts its own rows, so the shared runtime must not also
      bind to the sort buttons. Two handlers on one button cancelled each other
      out: the reactive update landed between them and the runtime read it back
      and inverted it, so the first press did nothing and the rest sorted the
      wrong way.
    -->
    <table class="wsu-table" :class="{ 'wsu-table--zebra': zebra }" data-wsu-sort="component">
      <caption :id="captionId">
        <slot name="caption">{{ caption }}</slot>
      </caption>

      <thead>
        <tr>
          <th v-for="column in columns" :key="column.key" scope="col" :aria-sort="ariaSort(column)">
            <button
              v-if="column.sortable"
              class="wsu-table__sort"
              type="button"
              @click="toggle(column)"
            >
              {{ column.label }}
              <Icon name="arrow-up-down" />
              <span class="wsu-sr-only">{{ sortHint(column) }}</span>
            </button>
            <template v-else>{{ column.label }}</template>
          </th>
        </tr>
      </thead>

      <tbody>
        <tr v-for="(row, index) in sortedRows" :key="row.id ?? index">
          <template v-for="(column, columnIndex) in columns" :key="column.key">
            <th v-if="rowHeader && columnIndex === 0" scope="row">
              <slot :name="`cell-${column.key}`" :row="row" :value="row[column.key]">
                {{ row[column.key] }}
              </slot>
            </th>
            <td v-else>
              <slot :name="`cell-${column.key}`" :row="row" :value="row[column.key]">
                {{ row[column.key] }}
              </slot>
            </td>
          </template>
        </tr>
      </tbody>
    </table>
  </div>
</template>
