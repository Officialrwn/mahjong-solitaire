import { useId, type ReactNode } from 'react'
import { LANGUAGES, useT, type Language, type StringKey } from '../i18n/index.ts'
import { TABLE_COLOURS, type Settings, type SettingsAction, type Switch as SwitchKey } from './settings.ts'
import { Icon } from './icons.tsx'
import { Sheet } from './Sheet.tsx'
import { SheetButton } from './SheetButton.tsx'

/** Language names are written in their own language, whatever the current one. */
const LANGUAGE_NAME: Readonly<Record<Language, string>> = { en: 'English', vi: 'Tiếng Việt' }

interface RowProps {
  readonly name: string
  readonly about?: string
  readonly control: (labelId: string) => ReactNode
}

function SettingRow({ name, about, control }: RowProps) {
  const id = useId()
  return (
    <div className="setrow">
      <span className="nm" id={id}>
        {name}
        {about && <small>{about}</small>}
      </span>
      {control(id)}
    </div>
  )
}

function Switch({ on, labelId, onToggle }: { on: boolean; labelId: string; onToggle: () => void }) {
  const t = useT()
  return (
    <button type="button" role="switch" aria-checked={on} aria-labelledby={labelId} className={on ? 'sw on' : 'sw'} onClick={onToggle}>
      <i />
      <span aria-hidden="true">{on ? t('on') : t('off')}</span>
    </button>
  )
}

interface SegmentedProps<V extends string> {
  readonly labelId: string
  readonly value: V
  readonly options: readonly (readonly [V, string])[]
  readonly onPick: (value: V) => void
}

function Segmented<V extends string>({ labelId, value, options, onPick }: SegmentedProps<V>) {
  return (
    <span className="seg" role="group" aria-labelledby={labelId}>
      {options.map(([v, label]) => (
        <button key={v} type="button" className={v === value ? 'on' : undefined} aria-pressed={v === value} onClick={() => onPick(v)}>
          {label}
        </button>
      ))}
    </span>
  )
}

const SWITCHES: readonly (readonly [SwitchKey, StringKey, StringKey])[] = [
  ['bigNumbers', 'big', 'bigD'],
  ['highlightFree', 'free', 'freeD'],
  ['sound', 'sound', 'soundD'],
]

interface Props {
  readonly settings: Settings
  /** Animations play now: the player's choice, or the device's. */
  readonly animations: boolean
  readonly onChange: (action: SettingsAction) => void
  /** Opens Settings → Your family; null hides the row (the family feature is off). */
  readonly onFamily: (() => void) | null
  readonly onClose: () => void
}

/** Every setting takes effect at once. */
export function SettingsSheet({ settings, animations, onChange, onFamily, onClose }: Props) {
  const t = useT()
  const toggle = (key: SwitchKey) => (labelId: string) => (
    <Switch on={settings[key]} labelId={labelId} onToggle={() => onChange({ type: 'toggle', key })} />
  )
  return (
    <Sheet title={t('settings')} testId="sheet-settings" onClose={onClose}>
      <SettingRow
        name={t('language')}
        control={(id) => (
          <Segmented
            labelId={id}
            value={settings.language}
            options={LANGUAGES.map((l) => [l, LANGUAGE_NAME[l]] as const)}
            onPick={(value) => onChange({ type: 'language', value })}
          />
        )}
      />
      {SWITCHES.map(([key, name, about]) => (
        <SettingRow key={key} name={t(name)} about={t(about)} control={toggle(key)} />
      ))}
      <SettingRow
        name={t('anim')}
        about={t('animD')}
        control={(id) => <Switch on={animations} labelId={id} onToggle={() => onChange({ type: 'animations', value: !animations })} />}
      />
      <SettingRow
        name={t('table')}
        control={(id) => (
          <Segmented
            labelId={id}
            value={settings.table}
            options={TABLE_COLOURS.map((c) => [c, t(c)] as const)}
            onPick={(value) => onChange({ type: 'table', value })}
          />
        )}
      />
      <SettingRow name={t('timer')} about={t('timerD')} control={toggle('timer')} />
      {onFamily && (
        <button type="button" className="navrow" onClick={onFamily}>
          <span className="nm">
            {t('family')}
            <small>{t('familyD')}</small>
          </span>
          <Icon name="chev" />
        </button>
      )}
      <SheetButton kind="primary" label={t('done')} onPress={onClose} />
    </Sheet>
  )
}
