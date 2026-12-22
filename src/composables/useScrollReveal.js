import { onMounted, onUnmounted } from 'vue'

export function useScrollReveal({
  selector = '.reveal',
  options = { threshold: 0.1 },
  repeat = false,
} = {}) {
  let observer = null
  let mutations = null

  const handleIntersect = (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('active')
      } else if (repeat) {
        entry.target.classList.remove('active')
      }
    })
  }

  onMounted(() => {
    observer = new IntersectionObserver(handleIntersect, options)
    const elements = document.querySelectorAll(selector)
    elements.forEach((element) => observer?.observe(element))

    // Also reveal elements added later (e.g. team members loaded from the admin content).
    mutations = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue
          if (node.matches(selector)) observer?.observe(node)
          node.querySelectorAll(selector).forEach((el) => observer?.observe(el))
        }
      }
    })
    mutations.observe(document.body, { childList: true, subtree: true })
  })

  onUnmounted(() => {
    mutations?.disconnect()
    mutations = null
    observer?.disconnect()
    observer = null
  })
}
