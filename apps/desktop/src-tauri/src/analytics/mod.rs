pub mod database;
pub mod dataset;
pub mod engine;
pub mod error;
pub mod query;
pub mod schema;
#[cfg(test)]
mod tests;

pub use database::DatabaseConfig;
pub use engine::AnalyticsEngine;
pub use error::AnalyticsError;
pub use query::{
    DatasetQueryOptions, FilterOperator, FilterSpec, QueryResult, SortDirection, SortSpec,
};
pub use schema::{ColumnMetadata, DatasetInfo};
