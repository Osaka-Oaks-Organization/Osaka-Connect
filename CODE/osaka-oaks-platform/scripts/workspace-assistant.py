#!/usr/bin/env python3
"""
Workspace Assistant - Intelligent navigation and file placement helper

Query documentation, scripts, and vault content. Get recommendations for
where to place files and which docs/scripts to use for your tasks.
"""

import sys
import json
import subprocess
from pathlib import Path
from typing import List, Dict, Any, Optional
from datetime import datetime
import re

class WorkspaceAssistant:
    """Intelligent workspace navigation and file placement assistant"""
    
    def __init__(self):
        self.code_path = Path(__file__).parent.parent
        self.vault_path = Path("/Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub")
        
        # Define searchable locations with metadata
        self.locations = {
            'docs': {
                'path': self.code_path / 'docs',
                'description': 'Project documentation and guides',
                'file_types': ['.md'],
                'purpose': 'Reference guides, setup instructions, workflows',
                'when_to_use': 'Looking for how-to guides, references, or documentation'
            },
            'scripts': {
                'path': self.code_path / 'scripts',
                'description': 'Automation scripts and tools',
                'file_types': ['.py', '.sh'],
                'purpose': 'Executable scripts for automation and workflows',
                'when_to_use': 'Need to run a command or automate a task'
            },
            'vault': {
                'path': self.code_path / 'vault',
                'description': 'Live link to Obsidian vault (all folders)',
                'file_types': ['.md'],
                'purpose': 'Access to all vault content from IDE',
                'when_to_use': 'Browse vault structure or access any vault folder'
            },
            'vault/projects': {
                'path': self.code_path / 'vault' / 'projects',
                'description': 'Project documentation and ADRs',
                'file_types': ['.md'],
                'purpose': 'Project-specific docs, architecture decisions, planning',
                'when_to_use': 'Working on projects, ADRs, or project planning'
            },
            'vault/daily-notes': {
                'path': self.code_path / 'vault' / 'daily-notes',
                'description': 'Daily notes and journals',
                'file_types': ['.md'],
                'purpose': 'Daily work logs, meeting notes, task tracking',
                'when_to_use': 'Daily journaling, tracking work, meeting notes'
            },
            'vault/runbooks': {
                'path': self.code_path / 'vault' / 'runbooks',
                'description': 'Operational runbooks and procedures',
                'file_types': ['.md'],
                'purpose': 'Step-by-step operational procedures',
                'when_to_use': 'Deployment, incident response, operations'
            },
            'vault/resources': {
                'path': self.code_path / 'vault' / 'resources',
                'description': 'Learning resources and references',
                'file_types': ['.md'],
                'purpose': 'Learning materials, tutorials, references',
                'when_to_use': 'Learning new tech, keeping references'
            },
            'vault/synced-docs': {
                'path': self.code_path / 'vault' / 'synced-docs',
                'description': 'Auto-synced CODE documentation',
                'file_types': ['.md'],
                'purpose': 'Mirror of docs/ folder in Obsidian',
                'when_to_use': 'View CODE docs in Obsidian'
            },
            'vault/templates': {
                'path': self.code_path / 'vault' / 'templates',
                'description': 'Reusable templates',
                'file_types': ['.md'],
                'purpose': 'Templates for notes, ADRs, documents',
                'when_to_use': 'Starting new document from template'
            }
        }
        
        # File placement rules
        self.placement_rules = {
            'documentation': {
                'extensions': ['.md'],
                'keywords': ['guide', 'readme', 'doc', 'reference', 'howto'],
                'location': 'docs/',
                'reasoning': 'Project documentation belongs in docs/ folder'
            },
            'script': {
                'extensions': ['.py', '.sh'],
                'keywords': ['script', 'automation', 'tool', 'cli'],
                'location': 'scripts/',
                'reasoning': 'Executable scripts belong in scripts/ folder'
            },
            'adr': {
                'extensions': ['.md'],
                'keywords': ['adr', 'architecture', 'decision'],
                'location': 'vault/projects/',
                'reasoning': 'ADRs are project decisions, belong in vault/projects/'
            },
            'project': {
                'extensions': ['.md'],
                'keywords': ['project', 'planning', 'design'],
                'location': 'vault/projects/',
                'reasoning': 'Project documentation belongs in vault/projects/'
            },
            'runbook': {
                'extensions': ['.md'],
                'keywords': ['runbook', 'procedure', 'deployment', 'incident'],
                'location': 'vault/runbooks/',
                'reasoning': 'Operational procedures belong in vault/runbooks/'
            },
            'daily': {
                'extensions': ['.md'],
                'keywords': ['daily', 'journal', 'log', 'notes'],
                'location': 'vault/daily-notes/',
                'reasoning': 'Daily notes belong in vault/daily-notes/'
            },
            'template': {
                'extensions': ['.md'],
                'keywords': ['template'],
                'location': 'vault/templates/',
                'reasoning': 'Reusable templates belong in vault/templates/'
            },
            'learning': {
                'extensions': ['.md'],
                'keywords': ['tutorial', 'learning', 'course', 'reference'],
                'location': 'vault/resources/',
                'reasoning': 'Learning materials belong in vault/resources/'
            }
        }
    
    def search_files(self, query: str, locations: Optional[List[str]] = None) -> List[Dict[str, Any]]:
        """Search for files matching query across specified locations"""
        if locations is None:
            locations = list(self.locations.keys())
        
        results = []
        query_lower = query.lower()
        
        for loc in locations:
            if loc not in self.locations:
                continue
            
            location_info = self.locations[loc]
            path = location_info['path']
            
            if not path.exists():
                continue
            
            # Search filenames
            for file_type in location_info['file_types']:
                for file_path in path.rglob(f'*{file_type}'):
                    if file_path.is_file():
                        file_name = file_path.name.lower()
                        
                        # Calculate relevance score
                        score = 0
                        if query_lower in file_name:
                            score += 10
                        
                        # Search content
                        try:
                            content = file_path.read_text(encoding='utf-8')
                            content_lower = content.lower()
                            if query_lower in content_lower:
                                score += 5
                                # Count occurrences
                                score += content_lower.count(query_lower)
                        except:
                            content = ""
                        
                        if score > 0:
                            results.append({
                                'file': str(file_path),
                                'name': file_path.name,
                                'location': loc,
                                'score': score,
                                'type': file_path.suffix,
                                'size': file_path.stat().st_size,
                                'modified': datetime.fromtimestamp(file_path.stat().st_mtime)
                            })
        
        # Sort by relevance score
        results.sort(key=lambda x: x['score'], reverse=True)
        return results
    
    def search_content(self, query: str, locations: Optional[List[str]] = None) -> List[Dict[str, Any]]:
        """Search file contents using ripgrep for speed"""
        if locations is None:
            locations = list(self.locations.keys())
        
        results = []
        
        for loc in locations:
            if loc not in self.locations:
                continue
            
            location_info = self.locations[loc]
            path = location_info['path']
            
            if not path.exists():
                continue
            
            try:
                # Use ripgrep for fast search
                cmd = [
                    'rg',
                    '--ignore-case',
                    '--line-number',
                    '--no-heading',
                    '--with-filename',
                    '--max-count', '3',  # Max 3 matches per file
                    query,
                    str(path)
                ]
                
                result = subprocess.run(cmd, capture_output=True, text=True)
                
                if result.returncode == 0:
                    for line in result.stdout.strip().split('\n'):
                        if not line:
                            continue
                        
                        parts = line.split(':', 2)
                        if len(parts) >= 3:
                            file_path = parts[0]
                            line_num = parts[1]
                            content = parts[2].strip()
                            
                            results.append({
                                'file': file_path,
                                'line': line_num,
                                'content': content,
                                'location': loc
                            })
            except FileNotFoundError:
                # ripgrep not installed, fall back to grep
                continue
        
        return results
    
    def suggest_placement(self, filename: str, description: str = "") -> List[Dict[str, Any]]:
        """Suggest where to place a file based on name and description"""
        suggestions = []
        
        filename_lower = filename.lower()
        description_lower = description.lower()
        combined = f"{filename_lower} {description_lower}"
        
        for rule_name, rule in self.placement_rules.items():
            score = 0
            
            # Check extension
            file_ext = Path(filename).suffix
            if file_ext in rule['extensions']:
                score += 5
            
            # Check keywords
            for keyword in rule['keywords']:
                if keyword in combined:
                    score += 3
            
            if score > 0:
                suggestions.append({
                    'location': rule['location'],
                    'score': score,
                    'reasoning': rule['reasoning'],
                    'type': rule_name
                })
        
        # Sort by score
        suggestions.sort(key=lambda x: x['score'], reverse=True)
        return suggestions
    
    def find_related(self, topic: str) -> Dict[str, List[str]]:
        """Find related docs, scripts, and vault content for a topic"""
        related = {
            'docs': [],
            'scripts': [],
            'vault': []
        }
        
        # Search docs
        doc_results = self.search_files(topic, ['docs'])
        related['docs'] = [r['file'] for r in doc_results[:5]]
        
        # Search scripts
        script_results = self.search_files(topic, ['scripts'])
        related['scripts'] = [r['file'] for r in script_results[:5]]
        
        # Search vault
        vault_locs = [loc for loc in self.locations if loc.startswith('vault')]
        vault_results = self.search_files(topic, vault_locs)
        related['vault'] = [r['file'] for r in vault_results[:5]]
        
        return related
    
    def get_recommendations(self, prompt: str) -> Dict[str, Any]:
        """Get intelligent recommendations based on user prompt"""
        prompt_lower = prompt.lower()
        
        recommendations = {
            'prompt': prompt,
            'suggestions': [],
            'related_docs': [],
            'related_scripts': [],
            'vault_content': []
        }
        
        # Analyze intent
        if any(word in prompt_lower for word in ['how', 'guide', 'setup', 'install']):
            recommendations['suggestions'].append({
                'type': 'search_docs',
                'action': 'Search documentation',
                'location': 'docs/',
                'reason': 'Your prompt suggests you need a guide or reference'
            })
        
        if any(word in prompt_lower for word in ['run', 'execute', 'script', 'automate']):
            recommendations['suggestions'].append({
                'type': 'search_scripts',
                'action': 'Search scripts',
                'location': 'scripts/',
                'reason': 'Your prompt suggests you need to run a script'
            })
        
        if any(word in prompt_lower for word in ['adr', 'decision', 'architecture']):
            recommendations['suggestions'].append({
                'type': 'search_vault',
                'action': 'Search project ADRs',
                'location': 'vault/projects/',
                'reason': 'Your prompt relates to architecture decisions'
            })
        
        if any(word in prompt_lower for word in ['deploy', 'incident', 'procedure', 'runbook']):
            recommendations['suggestions'].append({
                'type': 'search_vault',
                'action': 'Search runbooks',
                'location': 'vault/runbooks/',
                'reason': 'Your prompt relates to operational procedures'
            })
        
        if any(word in prompt_lower for word in ['learn', 'tutorial', 'reference']):
            recommendations['suggestions'].append({
                'type': 'search_vault',
                'action': 'Search resources',
                'location': 'vault/resources/',
                'reason': 'Your prompt relates to learning resources'
            })
        
        # Extract key terms for search
        keywords = re.findall(r'\b\w{4,}\b', prompt_lower)
        common_words = {'what', 'where', 'when', 'which', 'need', 'want', 'help', 'find', 'create', 'make'}
        search_terms = [k for k in keywords if k not in common_words]
        
        # Search for related content
        if search_terms:
            main_term = search_terms[0]
            related = self.find_related(main_term)
            recommendations['related_docs'] = related['docs']
            recommendations['related_scripts'] = related['scripts']
            recommendations['vault_content'] = related['vault']
        
        return recommendations
    
    def interactive_query(self):
        """Interactive query mode"""
        print("\n" + "="*70)
        print("🤖 Workspace Assistant")
        print("="*70)
        print("\nI can help you:")
        print("  • Find documentation, scripts, and vault content")
        print("  • Suggest where to place files")
        print("  • Recommend relevant resources for your task")
        print("\nCommands:")
        print("  search <query>    - Search all locations")
        print("  find <topic>      - Find related docs/scripts/vault content")
        print("  place <filename>  - Suggest where to place a file")
        print("  prompt <question> - Get recommendations for your task")
        print("  locations         - Show all searchable locations")
        print("  help              - Show this help")
        print("  quit              - Exit")
        print("\n" + "="*70 + "\n")
        
        while True:
            try:
                user_input = input("📝 What do you need? > ").strip()
                
                if not user_input:
                    continue
                
                if user_input.lower() in ['quit', 'exit', 'q']:
                    print("\n✅ Goodbye!\n")
                    break
                
                parts = user_input.split(maxsplit=1)
                command = parts[0].lower()
                args = parts[1] if len(parts) > 1 else ""
                
                if command == 'search':
                    self.handle_search(args)
                elif command == 'find':
                    self.handle_find(args)
                elif command == 'place':
                    self.handle_place(args)
                elif command == 'prompt':
                    self.handle_prompt(args)
                elif command == 'locations':
                    self.handle_locations()
                elif command == 'help':
                    self.interactive_query()
                    break
                else:
                    # Treat as prompt
                    self.handle_prompt(user_input)
            
            except KeyboardInterrupt:
                print("\n\n✅ Goodbye!\n")
                break
            except Exception as e:
                print(f"\n❌ Error: {e}\n")
    
    def handle_search(self, query: str):
        """Handle search command"""
        if not query:
            print("❌ Please provide a search query\n")
            return
        
        print(f"\n🔍 Searching for: '{query}'...\n")
        results = self.search_files(query)
        
        if not results:
            print("❌ No results found\n")
            return
        
        print(f"✅ Found {len(results)} results:\n")
        for i, result in enumerate(results[:10], 1):
            print(f"{i}. {result['name']}")
            print(f"   📍 {result['location']}")
            print(f"   📄 {result['file']}")
            print(f"   ⭐ Score: {result['score']}")
            print()
    
    def handle_find(self, topic: str):
        """Handle find command"""
        if not topic:
            print("❌ Please provide a topic\n")
            return
        
        print(f"\n🔍 Finding related content for: '{topic}'...\n")
        related = self.find_related(topic)
        
        if related['docs']:
            print("📚 Related Documentation:")
            for doc in related['docs']:
                print(f"   • {Path(doc).name}")
                print(f"     {doc}")
            print()
        
        if related['scripts']:
            print("🔧 Related Scripts:")
            for script in related['scripts']:
                print(f"   • {Path(script).name}")
                print(f"     {script}")
            print()
        
        if related['vault']:
            print("📝 Related Vault Content:")
            for item in related['vault']:
                print(f"   • {Path(item).name}")
                print(f"     {item}")
            print()
        
        if not any([related['docs'], related['scripts'], related['vault']]):
            print("❌ No related content found\n")
    
    def handle_place(self, filename: str):
        """Handle placement suggestion"""
        if not filename:
            print("❌ Please provide a filename\n")
            return
        
        print(f"\n📂 Suggesting placement for: '{filename}'...\n")
        
        # Ask for description
        description = input("📝 Brief description (optional): ").strip()
        
        suggestions = self.suggest_placement(filename, description)
        
        if not suggestions:
            print("\n❌ No specific recommendations. Consider:")
            print("   • docs/ - for documentation")
            print("   • scripts/ - for executable scripts")
            print("   • vault/projects/ - for project-related content")
            print()
            return
        
        print("\n✅ Placement Recommendations:\n")
        for i, suggestion in enumerate(suggestions, 1):
            print(f"{i}. {suggestion['location']}")
            print(f"   💡 {suggestion['reasoning']}")
            print(f"   ⭐ Score: {suggestion['score']}")
            print()
    
    def handle_prompt(self, prompt: str):
        """Handle user prompt for recommendations"""
        if not prompt:
            print("❌ Please provide a prompt\n")
            return
        
        print(f"\n🤖 Analyzing: '{prompt}'...\n")
        recommendations = self.get_recommendations(prompt)
        
        if recommendations['suggestions']:
            print("💡 Suggestions:")
            for suggestion in recommendations['suggestions']:
                print(f"   • {suggestion['action']}")
                print(f"     📍 {suggestion['location']}")
                print(f"     💬 {suggestion['reason']}")
                print()
        
        if recommendations['related_docs']:
            print("📚 Relevant Documentation:")
            for doc in recommendations['related_docs'][:3]:
                print(f"   • {Path(doc).name}")
            print()
        
        if recommendations['related_scripts']:
            print("🔧 Relevant Scripts:")
            for script in recommendations['related_scripts'][:3]:
                print(f"   • {Path(script).name}")
            print()
        
        if recommendations['vault_content']:
            print("📝 Relevant Vault Content:")
            for item in recommendations['vault_content'][:3]:
                print(f"   • {Path(item).name}")
            print()
    
    def handle_locations(self):
        """Show all searchable locations"""
        print("\n📂 Searchable Locations:\n")
        for name, info in self.locations.items():
            print(f"📍 {name}")
            print(f"   Path: {info['path']}")
            print(f"   Purpose: {info['purpose']}")
            print(f"   When: {info['when_to_use']}")
            print()

def main():
    """Main entry point"""
    import argparse
    
    parser = argparse.ArgumentParser(
        description='Workspace Assistant - Navigate and query your workspace'
    )
    parser.add_argument('--search', '-s', help='Search for files')
    parser.add_argument('--find', '-f', help='Find related content for topic')
    parser.add_argument('--place', '-p', help='Suggest placement for file')
    parser.add_argument('--prompt', help='Get recommendations for prompt')
    parser.add_argument('--locations', '-l', action='store_true', help='Show locations')
    parser.add_argument('--interactive', '-i', action='store_true', help='Interactive mode')
    
    args = parser.parse_args()
    assistant = WorkspaceAssistant()
    
    if args.search:
        assistant.handle_search(args.search)
    elif args.find:
        assistant.handle_find(args.find)
    elif args.place:
        assistant.handle_place(args.place)
    elif args.prompt:
        assistant.handle_prompt(args.prompt)
    elif args.locations:
        assistant.handle_locations()
    else:
        # Default to interactive mode
        assistant.interactive_query()

if __name__ == '__main__':
    main()
