/// Caps memory and CPU time. macOS ignores the memory cap; production is Linux.
pub fn apply() {
    #[cfg(unix)]
    unsafe {
        let set = |what, value: u64| {
            let limit = libc::rlimit { rlim_cur: value as _, rlim_max: value as _ };
            libc::setrlimit(what, &limit);
        };
        #[cfg(target_os = "linux")]
        set(libc::RLIMIT_AS, 3 * 1024 * 1024 * 1024);
        set(libc::RLIMIT_CPU, 120);
        set(libc::RLIMIT_FSIZE, 600 * 1024 * 1024);
        set(libc::RLIMIT_CORE, 0);
    }
}
