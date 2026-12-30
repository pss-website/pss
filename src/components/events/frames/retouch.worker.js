import { skinChange } from './retouch'

self.onmessage = ({ data: { data, w, h } }) => {
    const change = skinChange(data, w, h)
    self.postMessage(change, [change.buffer])
}
