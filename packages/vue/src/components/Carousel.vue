<script setup>
/**
 * A set of slides, moved between with Previous and Next buttons or a row of
 * dots, one at a time.
 *
 * The dots are `Tabs` under a different name: `role="tablist"`, a roving
 * tabindex, and the same Left/Right/Home/End movement (2.1.1). Previous and
 * Next call the same `select()` a dot does, so an arrow key on a dot and a
 * press of Next can never disagree about which slide is current.
 *
 * It never advances on its own. WCAG 2.2.2 requires a way to pause anything
 * that moves without being asked; a carousel that only moves because someone
 * pressed Previous, Next or a dot does not trigger that, so this carries no
 * autoplay and no pause button to go with one. `TextRotate` is the component
 * for content that should rotate unattended, and it carries the pause control
 * that decision requires.
 *
 * `data-wsu-carousel="component"` opts this out of the shared runtime in
 * `@waynestate/wayne-ui-css/theme`, the same way `Tabs` opts out of
 * `initTabs()`: Vue already owns `aria-selected` here, and a plain DOM
 * listener bound to the same dot would race it, selecting and immediately
 * reverting.
 */
import { computed, nextTick, useId, useTemplateRef } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({
  /** `[{ id, label }]`. `label` names the slide in the dot's screen-reader-only text; content comes from the slot named after `id`. */
  slides: { type: Array, default: () => [] },
  /** Selected slide id. */
  modelValue: { type: String, default: '' },
  /** Names the carousel region for screen reader users. */
  label: { type: String, required: true },
})

const emit = defineEmits(['update:modelValue'])

const uid = useId()
const dotRefs = useTemplateRef('dotRefs')

const selected = computed(() => props.modelValue || props.slides[0]?.id || '')
const activeIndex = computed(() => Math.max(props.slides.findIndex((slide) => slide.id === selected.value), 0))

const slideId = (id) => `${uid}-slide-${id}`
const tabId = (id) => `${uid}-tab-${id}`

function select(id) {
  emit('update:modelValue', id)
}

async function focusDot(index) {
  const last = props.slides.length - 1
  const wrapped = index < 0 ? last : index > last ? 0 : index
  select(props.slides[wrapped].id)
  await nextTick()
  dotRefs.value?.[wrapped]?.focus()
}

function onKeydown(event, index) {
  const last = props.slides.length - 1
  const keys = {
    ArrowLeft: () => focusDot(index - 1),
    ArrowRight: () => focusDot(index + 1),
    Home: () => focusDot(0),
    End: () => focusDot(last),
  }

  if (keys[event.key]) {
    event.preventDefault()
    keys[event.key]()
  }
}

function step(delta) {
  const last = props.slides.length - 1
  const next = activeIndex.value + delta
  select(props.slides[next < 0 ? last : next > last ? 0 : next].id)
}
</script>

<template>
  <div class="wsu-carousel" data-wsu-carousel="component" role="region" aria-roledescription="carousel" :aria-label="label">
    <div class="wsu-carousel__slides">
      <div
        v-for="slide in slides"
        :key="slide.id"
        class="wsu-carousel__slide"
        role="tabpanel"
        aria-roledescription="slide"
        :id="slideId(slide.id)"
        :aria-labelledby="tabId(slide.id)"
        :hidden="slide.id !== selected || undefined"
        tabindex="0"
      >
        <slot :name="slide.id" :slide="slide" />
      </div>
    </div>

    <div class="wsu-carousel__controls">
      <button type="button" class="wsu-carousel__prev" aria-label="Previous slide" @click="step(-1)">
        <Icon name="chevron-left" />
      </button>

      <div class="wsu-carousel__dots" role="tablist" :aria-label="`Slides in ${label}`">
        <button
          v-for="(slide, index) in slides"
          :key="slide.id"
          ref="dotRefs"
          class="wsu-carousel__tab"
          type="button"
          role="tab"
          :id="tabId(slide.id)"
          :aria-selected="String(slide.id === selected)"
          :aria-controls="slideId(slide.id)"
          :tabindex="slide.id === selected ? 0 : -1"
          @click="select(slide.id)"
          @keydown="onKeydown($event, index)"
        >
          <span class="wsu-sr-only">Slide {{ index + 1 }}: {{ slide.label }}</span>
        </button>
      </div>

      <button type="button" class="wsu-carousel__next" aria-label="Next slide" @click="step(1)">
        <Icon name="chevron-right" />
      </button>
    </div>
  </div>
</template>
