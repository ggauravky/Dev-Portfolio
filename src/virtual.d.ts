declare module 'virtual:home-data' {
    const data: ReturnType<typeof import('./components/home/homeData').homeData>
    export default data
}
