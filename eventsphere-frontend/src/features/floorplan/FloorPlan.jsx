import { useMemo, useRef, useState } from 'react'
import { Accessibility, Minus, Move, Plus, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { booths as seedBooths } from '../../data/mockData'
import { useAppStore } from '../../stores/useAppStore'
import { Button, StatusBadge } from '../../components/ui'

const statusLabel = {
  available: 'Available',
  reserved: 'Reserved',
  allocated: 'Allocated',
  unavailable: 'Unavailable',
}

export function FloorPlan({ mode = 'attendee', embedded = false }) {
  const [booths, setBooths] = useState(seedBooths)
  const [zoom, setZoom] = useState(1)
  const [query, setQuery] = useState('')
  const [hall, setHall] = useState('Hall A')
  const [listView, setListView] = useState(false)
  const selected = useAppStore((state) => state.selectedBooth)
  const selectBooth = useAppStore((state) => state.selectBooth)
  const drag = useRef(null)
  const visible = useMemo(
    () =>
      booths.filter((booth) =>
        `${booth.number} ${booth.exhibitor || ''}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [booths, query],
  )

  const handlePointerDown = (event, booth) => {
    selectBooth(booth)
    if (mode !== 'admin') return
    const surface = event.currentTarget.parentElement.getBoundingClientRect()
    drag.current = {
      id: booth.id,
      offsetX: (event.clientX - surface.left) / zoom - booth.x,
      offsetY: (event.clientY - surface.top) / zoom - booth.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const handlePointerMove = (event) => {
    if (!drag.current || mode !== 'admin') return
    const surface = event.currentTarget.parentElement.getBoundingClientRect()
    const x = Math.max(
      12,
      Math.min(350, (event.clientX - surface.left) / zoom - drag.current.offsetX),
    )
    const y = Math.max(
      12,
      Math.min(318, (event.clientY - surface.top) / zoom - drag.current.offsetY),
    )
    setBooths((rows) => rows.map((row) => (row.id === drag.current.id ? { ...row, x, y } : row)))
  }
  const reserve = () => {
    if (!selected || selected.status !== 'available') return
    setBooths((rows) =>
      rows.map((row) =>
        row.id === selected.id ? { ...row, status: 'reserved', exhibitor: 'Nexora Systems' } : row,
      ),
    )
    selectBooth({ ...selected, status: 'reserved', exhibitor: 'Nexora Systems' })
    toast.success(`${selected.number} reserved in demo mode`)
  }

  return (
    <section className={`floorplan ${embedded ? 'floorplan--embedded' : ''}`}>
      <div className="floorplan__toolbar">
        <div className="segmented" aria-label="Hall selector">
          <button
            className={hall === 'Hall A' ? 'is-active' : ''}
            onClick={() => setHall('Hall A')}
          >
            Hall A
          </button>
          <button
            className={hall === 'Hall B' ? 'is-active' : ''}
            onClick={() => setHall('Hall B')}
          >
            Hall B
          </button>
        </div>
        <label className="floorplan__search">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Booth or exhibitor"
          />
        </label>
        <div className="floorplan__zoom">
          <button
            type="button"
            onClick={() => setZoom(Math.max(0.75, zoom - 0.25))}
            aria-label="Zoom out"
          >
            <Minus size={16} />
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom(Math.min(1.5, zoom + 0.25))}
            aria-label="Zoom in"
          >
            <Plus size={16} />
          </button>
        </div>
        <button
          type="button"
          className={`icon-button ${listView ? 'is-active' : ''}`}
          onClick={() => setListView(!listView)}
          title="Accessible list view"
        >
          <Accessibility size={18} />
        </button>
      </div>
      <div className="floorplan__content">
        {listView ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Booth</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Exhibitor</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((booth) => (
                  <tr key={booth.id} onClick={() => selectBooth(booth)}>
                    <td className="mono">{booth.number}</td>
                    <td>{booth.category}</td>
                    <td>
                      <StatusBadge status={booth.status} />
                    </td>
                    <td>{booth.exhibitor || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="floorplan__viewport">
            <div className="floorplan__surface" style={{ transform: `scale(${zoom})` }}>
              <div className="floorplan__entrance">ENTRANCE · {hall}</div>
              <div className="floorplan__aisle floorplan__aisle--h">MAIN AISLE</div>
              <div className="floorplan__aisle floorplan__aisle--v">NORTH AISLE</div>
              {visible.map((booth) => (
                <button
                  key={booth.id}
                  type="button"
                  className={`booth booth--${booth.status} ${selected?.id === booth.id ? 'is-selected' : ''}`}
                  style={{ left: booth.x, top: booth.y, width: booth.width, height: booth.height }}
                  onPointerDown={(event) => handlePointerDown(event, booth)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={() => {
                    drag.current = null
                  }}
                  aria-label={`${booth.number}, ${statusLabel[booth.status]}${booth.exhibitor ? `, ${booth.exhibitor}` : ''}`}
                >
                  <span>{booth.number}</span>
                  <small>{booth.exhibitor || statusLabel[booth.status]}</small>
                  {mode === 'admin' && <Move size={12} />}
                </button>
              ))}
            </div>
          </div>
        )}
        <aside className="floorplan__panel">
          {selected ? (
            <>
              <button
                type="button"
                className="icon-button floorplan__panel-close"
                onClick={() => selectBooth(null)}
                aria-label="Close booth details"
              >
                <X size={16} />
              </button>
              <span className="eyebrow">Selected booth</span>
              <h3 className="mono">{selected.number}</h3>
              <StatusBadge status={selected.status} />
              <dl>
                <div>
                  <dt>Category</dt>
                  <dd>{selected.category}</dd>
                </div>
                <div>
                  <dt>Size</dt>
                  <dd>
                    {selected.width / 10} × {selected.height / 10} m
                  </dd>
                </div>
                <div>
                  <dt>Exhibitor</dt>
                  <dd>{selected.exhibitor || 'Unassigned'}</dd>
                </div>
              </dl>
              {mode === 'exhibitor' && (
                <Button onClick={reserve} disabled={selected.status !== 'available'}>
                  {selected.status === 'available'
                    ? 'Reserve this booth'
                    : 'Unavailable for reservation'}
                </Button>
              )}
              {mode === 'admin' && (
                <>
                  <Button onClick={() => toast.success('Layout changes saved locally')}>
                    Save position
                  </Button>
                  <Button variant="secondary" onClick={() => toast.success('Booth editor opened')}>
                    Edit booth details
                  </Button>
                </>
              )}
              {mode === 'attendee' && selected.exhibitor && (
                <Button onClick={() => toast.success('Exhibitor profile opened')}>
                  View exhibitor
                </Button>
              )}
            </>
          ) : (
            <div className="floorplan__hint">
              <Move size={24} />
              <h3>Select a booth</h3>
              <p>
                {mode === 'admin'
                  ? 'Choose and drag a booth to update its position.'
                  : mode === 'exhibitor'
                    ? 'Available booths can be selected for reservation.'
                    : 'Explore exhibitors and locations on the published plan.'}
              </p>
            </div>
          )}
        </aside>
      </div>
      <div className="floorplan__legend">
        {Object.entries(statusLabel).map(([status, label]) => (
          <span key={status}>
            <i className={`legend-dot legend-dot--${status}`} />
            {label}
          </span>
        ))}
        <span>
          <i className="legend-dot legend-dot--selected" />
          Selected
        </span>
      </div>
    </section>
  )
}
