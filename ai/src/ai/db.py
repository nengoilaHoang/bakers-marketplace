from pgvector.psycopg import register_vector
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from .config import settings


def _configure_connection(conn):
    conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
    conn.commit()
    register_vector(conn)


database_url = (
    f"postgresql://{settings.db_user}:{settings.db_pass}"
    f"@{settings.db_host}:{settings.db_port}/{settings.db_name}"
)

pool = ConnectionPool(
    conninfo=database_url,
    min_size=1,
    max_size=5,
    open=False,
    configure=_configure_connection,
    kwargs={"row_factory": dict_row},
)


def open_pool() -> None:
    pool.open(wait=True)


def close_pool() -> None:
    pool.close()


def search_knowledge_chunks(
    embedding: list[float],
    topic: str | None = None,
    top_k: int = 5,
) -> list[dict]:
    sql = """
        SELECT
            kc.id,
            kc.article_id,
            ka.title AS article_title,
            ka.topic,
            kc.content,
            kc.metadata,
            1 - (kc.embedding <=> %s::vector) AS similarity
        FROM knowledge_chunks kc
        JOIN knowledge_articles ka ON ka.id = kc.article_id
        WHERE kc.embedding IS NOT NULL
            AND (%s::guide_topic IS NULL OR ka.topic = %s::guide_topic)
        ORDER BY kc.embedding <=> %s::vector
        LIMIT %s
    """

    with pool.connection() as conn, conn.cursor() as cur:
        cur.execute(sql, (embedding, topic, topic, embedding, top_k))
        return cur.fetchall()


def search_component_schemas(
    embedding: list[float],
    category: str | None = None,
    top_k: int = 2,
) -> list[dict]:
    sql = """
        SELECT
            cs.id,
            cs.component_category,
            cs.component_type,
            cs.display_name,
            cs.description,
            cs.allowed_children,
            1 - (cs.embedding <=> %s::vector) AS similarity,
            COALESCE(
                (
                    SELECT jsonb_agg(
                        jsonb_strip_nulls(
                            jsonb_build_object(
                                'key', pd.key,
                                'dataType', pd.data_type,
                                'isRequired', pd.is_required,
                                'enumOptions', NULLIF(pd.enum_options, '{}'::text[])
                            )
                        )
                    )
                    FROM prop_definitions pd
                    WHERE pd.component_schema_id = cs.id
                ),
                '[]'::jsonb
            ) AS props
        FROM component_schemas cs
        WHERE cs.embedding IS NOT NULL
            AND (%s::component_category IS NULL OR cs.component_category = %s::component_category)
        ORDER BY cs.embedding <=> %s::vector
        LIMIT %s
    """
    with pool.connection() as conn, conn.cursor() as cur:
        cur.execute(sql, (embedding, category, category, embedding, top_k))
        return cur.fetchall()
