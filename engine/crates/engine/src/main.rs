//! One job per process: a JSON job on stdin, files in `outDir`, a JSON reply on stdout.
//! The API kills the process when it takes too long, so a hostile file can only hurt itself.

mod error;
mod job;
mod jpeg_privacy;
mod limits;
mod ops;
mod pdf;
mod raster;
#[cfg(test)]
mod testing;
mod view;

use std::io::Read;

use error::{Error, Result};
use job::{Job, Reply};

fn run() -> Result<Reply> {
    let mut raw = String::new();
    std::io::stdin().read_to_string(&mut raw)?;
    let job: Job = serde_json::from_str(&raw)?;
    ops::dispatch(&job)
}

fn main() {
    limits::apply();
    // A panic in a parser is a broken input, not a crash to report.
    std::panic::set_hook(Box::new(|_| {}));
    let reply = std::panic::catch_unwind(run).unwrap_or_else(|_| Err(Error::damaged()));
    match reply {
        Ok(reply) => println!("{}", serde_json::json!({ "ok": true, "files": reply.files, "meta": reply.meta })),
        Err(error) => {
            println!("{}", serde_json::json!({ "ok": false, "code": error.code, "message": error.message }));
            std::process::exit(1);
        }
    }
}
