# frozen_string_literal: true

require 'date'

module RoboMico
  # Reads project metadata from `_data/music/*.yml` and builds the discography
  # data for the music landing pages and one page per music project for every
  # locale.
  module MusicCatalog
    DEFAULT_BACKGROUND = '/assets/img/banner-bg-default.png'
    CATALOG_PATH = '/memset0x3f'
    DEFAULT_LOCALES = %w[en zh-CN].freeze

    module_function

    def normalize_date(value)
      return nil if value.nil? || value.to_s.strip.empty?

      case value
      when DateTime, Time
        value.strftime('%Y-%m-%d')
      when Date
        value.strftime('%Y-%m-%d')
      else
        Date.parse(value.to_s).strftime('%Y-%m-%d')
      end
    rescue ArgumentError
      value.to_s
    end

    def normalize_name(raw, fallback)
      hash = raw.is_a?(Hash) ? raw.transform_keys(&:to_s) : {}
      en = hash['en']
      zh = hash['zh-CN'] || hash['zh_cn'] || hash['zh']
      if en.nil? && zh.nil? && !raw.nil?
        en = raw.to_s
        zh = raw.to_s
      end
      en = zh if en.nil? || en.to_s.empty?
      en ||= fallback.to_s
      zh = en if zh.nil? || zh.to_s.empty?
      { 'en' => en.to_s, 'zh-CN' => zh.to_s }
    end

    def normalize_links(raw)
      return [] unless raw.is_a?(Hash)

      raw.filter_map do |key, url|
        next if url.nil? || url.to_s.strip.empty?

        { 'key' => key.to_s, 'url' => url.to_s.strip }
      end
    end

    def normalize_resources(raw)
      return [] unless raw.is_a?(Hash)

      raw.filter_map do |id, resource|
        next unless resource.is_a?(Hash)

        filename = resource['filename'] || resource['fliename']
        {
          'id' => id.to_s,
          'license' => resource['license'].to_s,
          'filename' => filename.to_s
        }
      end
    end

    def normalize_entries(raw)
      entries =
        case raw
        when Hash
          raw.map { |id, entry| [id.to_s, entry] }
        when Array
          raw.each_with_index.map { |entry, index| [(index + 1).to_s, entry] }
        else
          []
        end

      entries.filter_map do |id, entry|
        next unless entry.is_a?(Hash)

        {
          'id' => id,
          'name' => normalize_name(entry['name'], id),
          'release_date' => normalize_date(entry['release_date']),
          'links' => normalize_links(entry['links']),
          'resources' => normalize_resources(entry['resources'])
        }
      end
    end

    def build_projects(site)
      data = site.data['music']
      return [] unless data.is_a?(Hash)

      data.filter_map do |id, raw|
        next unless raw.is_a?(Hash)
        next if id.to_s.start_with?('.')

        background = raw['background'].to_s.strip
        background = DEFAULT_BACKGROUND if background.empty?

        entries = normalize_entries(raw['entries'])
        {
          'id' => id.to_s,
          'name' => normalize_name(raw['name'], id.to_s),
          'type' => raw['type'].to_s.downcase,
          'background' => background,
          'release_date' => normalize_date(raw['release_date']),
          'links' => normalize_links(raw['links']),
          'entries' => entries,
          'entry_count' => entries.size,
          'resources' => normalize_resources(raw['resources'])
        }
      end
    end

    def project_url(locale, id)
      prefix = locale == 'en' ? '' : "/#{locale}"
      "#{prefix}#{CATALOG_PATH}/#{id}/"
    end

    def base_path(locale)
      prefix = locale == 'en' ? '' : "/#{locale}"
      "#{prefix}#{CATALOG_PATH}"
    end

    def sort_projects(projects)
      projects.sort do |a, b|
        ad = a['release_date']
        bd = b['release_date']
        if ad && bd
          cmp = bd <=> ad
          cmp.zero? ? a['id'] <=> b['id'] : cmp
        elsif ad
          -1
        elsif bd
          1
        else
          a['id'] <=> b['id']
        end
      end
    end

    def group_by_year(projects)
      groups = []
      projects.each do |project|
        year = project['release_date']&.slice(0, 4) || 'unknown'
        group = groups.find { |item| item['year'] == year }
        unless group
          group = { 'year' => year, 'projects' => [] }
          groups << group
        end
        group['projects'] << project
      end
      groups
    end

    class Generator < Jekyll::Generator
      safe true
      priority :normal

      def generate(site)
        projects = RoboMico::MusicCatalog.build_projects(site)
        attach_project_pages(site, projects)

        per_page = ((site.config.dig('music', 'per_page') ||
          site.config.dig('pagination', 'per_page') || 5).to_i)
        per_page = 5 if per_page <= 0

        sorted = RoboMico::MusicCatalog.sort_projects(projects)
        total = sorted.size
        total_pages = [(total.to_f / per_page).ceil, 1].max

        site.pages.each do |page|
          next unless page.data['layout'] == 'memset0x3f'

          locale = page.data['lang']
          locale = detect_locale(page.url) if locale.nil? || locale.to_s.empty?
          projects_with_urls = sorted.map do |project|
            project.merge('url' => RoboMico::MusicCatalog.project_url(locale, project['id']))
          end

          page.data['discography'] = {
            'projects' => projects_with_urls,
            'year_groups' => RoboMico::MusicCatalog.group_by_year(projects_with_urls),
            'current_page' => 1,
            'total_pages' => total_pages,
            'per_page' => per_page,
            'total_projects' => total,
            'base_url' => RoboMico::MusicCatalog.base_path(locale)
          }
        end
      end

      private

      def attach_project_pages(site, projects)
        projects_by_id = projects.to_h { |project| [project['id'], project] }
        source = File.expand_path(site.source)

        site.pages.each do |page|
          path = page.path.to_s.tr('\\', '/')
          path = path.sub(%r{\A#{Regexp.escape(source)}/?}, '') if path.start_with?(source)
          match = path.match(%r{\Amusic-projects/([^/]+)/([^/]+)\.(?:md|markdown|html)\z}i)
          next unless match

          locale = match[1]
          id = (page.data['project'] || match[2]).to_s
          project = projects_by_id[id]
          next unless project

          page.data['layout'] = 'music-project'
          page.data['lang'] = locale
          page.data['title'] = project['name'][locale] || project['name']['en'] || id
          page.data['permalink'] = RoboMico::MusicCatalog.project_url(locale, id)
          # URL may have been cached before the generator assigns the permalink.
          page.instance_variable_set(:@url, nil)
          page.data['project'] = project
          page.data['discography_url'] = RoboMico::MusicCatalog.base_path(locale)
        end
      end

      def detect_locale(url)
        match = url.to_s.match(%r{\A/([^/]+)/memset0x3f/?\z})
        return 'en' if match.nil?

        match[1] == 'en' ? 'en' : match[1]
      end
    end
  end
end
