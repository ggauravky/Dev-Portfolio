declare module 'virtual:home-data' {
    const data: ReturnType<typeof import('./components/home/homeData').homeData>
    export default data
}

declare module 'virtual:skill-projects' {
    const data: ReturnType<typeof import('./components/home/homeData').skillProjects>
    export default data
}
