declare module 'virtual:home-data' {
    const data: ReturnType<typeof import('./components/home/homeData').homeData>
    export default data
}

declare module 'virtual:search-index' {
    const data: import('./lib/searchMatch').SearchEntry[]
    export default data
}

declare module 'virtual:skill-projects' {
    const data: ReturnType<typeof import('./components/home/homeData').skillProjects>
    export default data
}

declare module 'virtual:post-index' {
    const data: ReturnType<typeof import('./components/home/homeData').postIndex>
    export default data
}
