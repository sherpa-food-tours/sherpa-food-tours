"use client";

import { useState, useCallback, type MouseEvent } from "react";
import { PostWithImage } from "../page";
import { slugify } from "@/app/helpers/slugify";
import Link from "next/link";
import { optimizedUrl } from "@/lib/wp-media";
import { articleDateTime, formatArticleDate } from "@/app/helpers/article-date";
import { PER_PAGE, travelGuidePagePath } from "../pagination";

interface InfiniteScrollProps {
    initialPosts: PostWithImage[];
    /** Pagina que renderizo el servidor (1 en /travel-guide/, n en /travel-guide/page/n/). */
    startPage?: number;
    totalPages?: number;
}

export default function InfiniteScroll({ initialPosts, startPage = 1, totalPages = 1 }: InfiniteScrollProps) {
    const [posts, setPosts] = useState<PostWithImage[]>(initialPosts);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(startPage < totalPages);
    const [page, setPage] = useState(startPage);

    // "Show More" es un link real a la pagina siguiente: sin JavaScript (y para los
    // buscadores) navega a /travel-guide/page/<n>/; con JavaScript se intercepta el click
    // y se agregan los articulos abajo, como antes.
    const loadMorePosts = useCallback(async (e?: MouseEvent) => {
        if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return; // abrir en otra pestaña
        e?.preventDefault();
        if (loading || !hasMore) return;

        setLoading(true);
        try {
            const nextPage = page + 1;
            const res = await fetch(`/api/travel-guide/posts?page=${nextPage}&limit=${PER_PAGE}`);
            if (!res.ok) {
                // Un 5xx es "el origen fallo", no "se acabaron los articulos". Cortando
                // hasMore ahi, un hipo de WordPress dejaba el listado trunco hasta que la
                // persona recargara. Se deja hasMore en true para reintentar en el proximo
                // scroll; el 4xx si corta, porque no se va a arreglar reintentando.
                if (res.status >= 500) {
                    console.error(`travel-guide: la API respondio ${res.status}, se reintenta`);
                    return;
                }
                setHasMore(false);
                return;
            }

            const json = await res.json();
            const newPosts: PostWithImage[] = json.data ?? [];

            if (newPosts.length === 0) {
                setHasMore(false);
                return;
            }

            setPosts(prev => [...prev, ...newPosts]);
            setPage(nextPage);
            if (nextPage >= totalPages) setHasMore(false);
        } catch (error) {
            console.error("Error loading more posts:", error);
            setHasMore(false);
        } finally {
            setLoading(false);
        }
    }, [loading, hasMore, page, totalPages]);

    return (
        <>
            <div className="travel-guide-third-section">
                {posts.map((post: PostWithImage, i: number) => {
                    let slug;

                    if (post.relaciones.ciudades && post.relaciones.ciudades.length > 0 && post.relaciones.ciudades[0]?.title) {
                        slug = post.relaciones.ciudades[0].title;
                    } else {
                        slug = null;
                    }

                    let url = null;

                    if (!slug) {
                        url = "/travel-guide/";
                    } else {
                        url = `/travel-guide/${slugify(slug)}/${post.slug}/`;
                    }

                    const cleanTitle = post.title.rendered.replace(/<[^>]*>/g, '');
                    const imageAlt = `${cleanTitle} - ${slug || 'Sherpa Food Tours'}`;
                    // Sin slug de WP no hay página de autor a la que enlazar: se muestra el nombre suelto.
                    const authorUrl = post.author_name?.slug ? `/author/${post.author_name.slug}/` : null;

                    // First element - full width with description
                    if (i === 0) {
                        return (
                            <div className={`preview-wrapper element-${i}`} key={post.id}>
                                <Link className="preview-item" href={url}>
                                    <div className="preview-image-container">
                                        <img
                                            decoding="async"
                                            src={optimizedUrl(post.image.img, 640)}
                                            alt={imageAlt}
                                            width="400"
                                            height="300"
                                            loading="eager"
                                        />
                                        <p className="preview-city">{slug}</p>
                                    </div>
                                    <div className="preview-data">
                                        <h3 dangerouslySetInnerHTML={{ __html: post.title.rendered }}></h3>
                                        <div dangerouslySetInnerHTML={{ __html: post.excerpt.rendered }} className="description"></div>
                                        <p className="preview-author"><span>By: </span>{authorUrl ? <Link href={authorUrl} onClick={(e) => e.stopPropagation()} className="preview-author-link">{post.author_name.name}</Link> : post.author_name.name}</p>
                                        {formatArticleDate(post.modified) && (
                                            <p className="preview-updated">
                                                Updated <time dateTime={articleDateTime(post.modified)}>{formatArticleDate(post.modified)}</time>
                                            </p>
                                        )}
                                    </div>
                                </Link>
                            </div>
                        );
                    }

                    // Second element - group with third element
                    if (i === 1) {
                        return (
                            <div className="preview-wrapper-group" key="group-1-2">
                                {[posts[1], posts[2]].map((p) => {
                                    if (!p) return null;
                                    const s = p.relaciones?.ciudades?.[0]?.title || null;
                                    const u = s
                                        ? `/travel-guide/${slugify(s)}/${p.slug}/`
                                        : "/travel-guide/";
                                    const cleanTitleGroup = p.title.rendered.replace(/<[^>]*>/g, '');
                                    const imageAltGroup = `${cleanTitleGroup} - ${s || 'Sherpa Food Tours'}`;
                                    const pAuthorUrl = p.author_name?.slug ? `/author/${p.author_name.slug}/` : null;

                                    return (
                                        <div className="preview-wrapper" key={p.id}>
                                            <Link className="preview-item" href={u}>
                                                <div className="preview-image-container">
                                                    <img
                                                        decoding="async"
                                                        src={optimizedUrl(p.image.img, 640)}
                                                        alt={imageAltGroup}
                                                        width="400"
                                                        height="300"
                                                        loading="eager"
                                                    />
                                                    <p className="preview-city">{s}</p>
                                                </div>
                                                <div className="preview-data">
                                                    <h3 dangerouslySetInnerHTML={{ __html: p.title.rendered }}></h3>
                                                    <p className="preview-author"><span>By: </span>{pAuthorUrl ? <Link href={pAuthorUrl} onClick={(e) => e.stopPropagation()} className="preview-author-link">{p.author_name.name}</Link> : p.author_name.name}</p>
                                                    {formatArticleDate(p.modified) && (
                                                        <p className="preview-updated">
                                                            Updated <time dateTime={articleDateTime(p.modified)}>{formatArticleDate(p.modified)}</time>
                                                        </p>
                                                    )}
                                                </div>
                                            </Link>
                                        </div>
                                    );
                                })}
                            </div>
                        );
                    }

                    // Elements after index 2 - list format
                    if (i > 2) {
                        return (
                            <div className="preview-wrapper list" key={post.id}>
                                <Link className="preview-item" href={url}>
                                    <div className="preview-image-container">
                                        <img
                                            decoding="async"
                                            src={optimizedUrl(post.image.img, 640)}
                                            alt={imageAlt}
                                            width="400"
                                            height="300"
                                            loading="lazy"
                                        />
                                        <p className="preview-city">{slug}</p>
                                    </div>
                                    <div className="preview-data">
                                        <h3>{cleanTitle}</h3>
                                        <p className="preview-author"><span>By: </span>{authorUrl ? <Link href={authorUrl} onClick={(e) => e.stopPropagation()} className="preview-author-link">{post.author_name.name}</Link> : post.author_name.name}</p>
                                        {formatArticleDate(post.modified) && (
                                            <p className="preview-updated">
                                                Updated <time dateTime={articleDateTime(post.modified)}>{formatArticleDate(post.modified)}</time>
                                            </p>
                                        )}
                                    </div>
                                </Link>
                            </div>
                        );
                    }

                    return null;
                })}
            </div>

            {hasMore && (
                <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    padding: '2rem'
                }}>
                    <a
                        href={travelGuidePagePath(page + 1)}
                        className="show-more"
                        onClick={loadMorePosts}
                        aria-disabled={loading}
                        aria-label="Load more travel guide articles"
                        style={{
                            background: 'none',
                            border: 'none',
                            padding: '0',
                            fontSize: '1rem',
                            color: loading ? '#ccc' : 'var(--main-color)',
                            textDecoration: 'underline',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            transition: 'color 0.3s ease',
                            fontFamily: 'var(--font-excelsior)',
                            textAlign: 'center'
                        }}
                    >
                        {loading ? 'Loading...' : 'Show More'}
                    </a>
                </div>
            )}

            {/* Links a todas las paginas, renderizados en el servidor: dejan cada articulo a
                pocos clics de /travel-guide/ aunque no se use el "Show More". */}
            {totalPages > 1 && (
                <nav aria-label="Travel guide pages" className="travel-guide-pagination" style={{
                    display: 'flex',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    padding: '0 2rem 2rem',
                    fontFamily: 'var(--font-excelsior)',
                    fontSize: '1rem',
                }}>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                        n === startPage ? (
                            <span key={n} aria-current="page" style={{ color: 'var(--title-color)', fontWeight: 700 }}>{n}</span>
                        ) : (
                            <Link key={n} href={travelGuidePagePath(n)} style={{ color: 'var(--main-color)', textDecoration: 'underline' }}>{n}</Link>
                        )
                    ))}
                </nav>
            )}

            {!hasMore && posts.length > PER_PAGE && (
                <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    padding: '2rem',
                    fontSize: '1rem',
                    color: '#666'
                }}>
                    No more articles to load
                </div>
            )}
        </>
    );
}
