// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
import { Search } from 'lucide-react'
import { SEARCH_ARIA_KEYS, SEARCH_KEYS, openSearch, prefetchSearch } from '../../lib/siteSearch'
import './controls.css'

export default function SearchButton() {
    return (
        <button
            type="button"
            className="ds-search-button"
            aria-haspopup="dialog"
            aria-keyshortcuts={SEARCH_ARIA_KEYS}
            onClick={openSearch}
            onPointerEnter={prefetchSearch}
            onFocus={prefetchSearch}
        >
            <Search aria-hidden="true" />
            <span>Find</span>
            <kbd aria-hidden="true">{SEARCH_KEYS}</kbd>
        </button>
    )
}
