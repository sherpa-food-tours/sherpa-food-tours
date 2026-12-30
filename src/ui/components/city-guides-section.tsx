import Link from "next/link";
import { optimizedUrl } from "@/lib/wp-media";
import { articleDateTime, formatArticleDate } from "@/app/helpers/article-date";
import type { PostWithImageData } from "@/app/utils/formatPostWithEmbed";

// Trello "bloque 'Guides for this city'" (quedó pendiente de "Architecture Issues"): las
// páginas de tour enlazan a los artículos del travel guide de su ciudad y a la página de la
// ciudad del travel guide. Mismo markup y clases que "Get to know the city" en /city/.
export default function CityGuidesSection({
    place,
    hubPath,
    posts,
}: {
    place: string;
    hubPath: string;
    posts: PostWithImageData[];
}) {
    if (posts.length === 0) return null;

    return (
        <section className="home-fifth-section not-ready-to-book">
            <div className="title-section">
                <h4>Guides for {place}</h4>
            </div>
            <div className="preview-wrapper">
                {posts.map((post, i) => (
                    <Link className="preview-item" key={post.id ?? post.slug ?? i} href={`${hubPath}${post.slug}/`}>
                        <div className="preview-image-container">
                            <img src={optimizedUrl(post.image.img, 640)} width={post.image.width} height={post.image.height} alt={post.image.alt} loading="lazy" />
                        </div>
                        <div className="preview-data">
                            {post.acf?.key && <span className="preview-key">{post.acf.key}</span>}
                            <h3 dangerouslySetInnerHTML={{ __html: post.title.rendered }}></h3>
                            <div className="preview-author">
                                <span>By:</span> {post.author_name.name}
                            </div>
                            {formatArticleDate(post.modified) && (
                                <p className="preview-updated">
                                    Updated <time dateTime={articleDateTime(post.modified)}>{formatArticleDate(post.modified)}</time>
                                </p>
                            )}
                        </div>
                    </Link>
                ))}
            </div>
            <Link href={hubPath} className="preview-read-all">Read The {place} Travel Guide</Link>
        </section>
    );
}
