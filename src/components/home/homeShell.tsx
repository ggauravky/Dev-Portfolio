// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Used only by scripts/home-shell.js, never by the browser bundle.
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../../context/AuthContext'
import Navbar from '../layout/Navbar'
import HomeContact from './HomeContact'
import HomeJourney from './HomeJourney'
import HomeNotebook from './HomeNotebook'
import HomeSkills from './HomeSkills'
import HomeTop from './HomeTop'

/**
 * The top of Home, and the rest switched off. pageArrival.js switches it on for a
 * refresh further down, which then has its place from the first paint (D-250).
 * A normal visit does not pay for laying it out.
 */
export const renderHomeShell = (): string => renderToStaticMarkup(
    <MemoryRouter><HomeTop><div id="home-lower" hidden><HomeJourney /><HomeNotebook /><HomeSkills /><HomeContact /></div></HomeTop></MemoryRouter>,
)

/** The header, the same on every page; pageArrival.js marks the current link. */
export const renderHeaderShell = (): string => renderToStaticMarkup(
    <MemoryRouter><AuthProvider><Navbar /></AuthProvider></MemoryRouter>,
)
