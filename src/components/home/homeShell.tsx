// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Used only by scripts/home-shell.js, never by the browser bundle.
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import HomeTop from './HomeTop'

export const renderHomeShell = (): string => renderToStaticMarkup(<MemoryRouter><HomeTop /></MemoryRouter>)
