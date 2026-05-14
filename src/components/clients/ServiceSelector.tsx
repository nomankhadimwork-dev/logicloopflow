'use client'

import { useState } from 'react'

interface Props {
  options: string[]
  selected: string[]
  onChange: (selected: string[]) => void
  placeholder?: string
}

export default function ServiceSelector({ options, selected, onChange, placeholder }: Props) {
  const initOther = selected.filter(s => !options.includes(s))
  const [showOther, setShowOther] = useState(initOther.length > 0)
  const [otherText, setOtherText] = useState(initOther.join(', '))

  function toggle(option: string) {
    onChange(
      selected.includes(option)
        ? selected.filter(s => s !== option)
        : [...selected, option]
    )
  }

  function handleOtherToggle(checked: boolean) {
    setShowOther(checked)
    if (!checked) {
      setOtherText('')
      onChange(selected.filter(s => options.includes(s)))
    }
  }

  function handleOtherText(text: string) {
    setOtherText(text)
    const predefined = selected.filter(s => options.includes(s))
    onChange(text.trim() ? [...predefined, text.trim()] : predefined)
  }

  return (
    <div className="border border-blue-100 rounded-lg p-3.5 bg-white">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5">
        {options.map(option => (
          <label key={option} className="flex items-center gap-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={() => toggle(option)}
              className="w-4 h-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500 focus:ring-offset-0 shrink-0"
            />
            <span className="text-sm text-slate-700 group-hover:text-slate-900 leading-tight">{option}</span>
          </label>
        ))}
        <label className="flex items-center gap-2 cursor-pointer group">
          <input
            type="checkbox"
            checked={showOther}
            onChange={e => handleOtherToggle(e.target.checked)}
            className="w-4 h-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500 focus:ring-offset-0 shrink-0"
          />
          <span className="text-sm text-slate-700 group-hover:text-slate-900">Other</span>
        </label>
      </div>
      {showOther && (
        <input
          type="text"
          value={otherText}
          onChange={e => handleOtherText(e.target.value)}
          placeholder={placeholder ?? 'Describe the service…'}
          className="mt-3 w-full border border-blue-100 rounded-lg px-3.5 py-2.5 text-sm bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white placeholder:text-slate-400"
        />
      )}
    </div>
  )
}
