// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
/** The project list, showing only the projects that use a skill. */
export const skillProjectsHref = (skill: string): string => `/projects?skill=${encodeURIComponent(skill)}`
