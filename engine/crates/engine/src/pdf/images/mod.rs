//! Makes the pictures inside a PDF smaller.

mod raster;
mod shrink;
mod usage;

pub use shrink::{Settings, shrink};
